import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, WebhookEventStatus } from '@prisma/client';
import { eventListQuerySchema, replayRequestSchema } from '@rwp/contracts';

import { SafeHttpException } from '../common/safe-http-exception';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../processing/queue.service';

@Injectable()
export class EventsService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
    @Inject(QueueService)
    private readonly queue: QueueService,
  ) {}

  async list(query: Record<string, unknown>) {
    const parsed = eventListQuerySchema.parse(query);
    const where: Prisma.WebhookEventWhereInput = {
      ...(parsed.provider ? { provider: parsed.provider } : {}),
      ...(parsed.status ? { status: parsed.status } : {}),
      ...(parsed.eventType ? { eventType: parsed.eventType } : {}),
      ...(parsed.externalEventId
        ? { externalEventId: { contains: parsed.externalEventId, mode: 'insensitive' } }
        : {}),
      ...(parsed.receivedFrom || parsed.receivedTo
        ? {
            receivedAt: {
              ...(parsed.receivedFrom ? { gte: parsed.receivedFrom } : {}),
              ...(parsed.receivedTo ? { lte: parsed.receivedTo } : {}),
            },
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.webhookEvent.count({ where }),
      this.prisma.webhookEvent.findMany({
        where,
        orderBy: { receivedAt: parsed.order },
        skip: (parsed.page - 1) * parsed.pageSize,
        take: parsed.pageSize,
        select: {
          id: true,
          provider: true,
          externalEventId: true,
          eventType: true,
          status: true,
          receivedAt: true,
          processedAt: true,
          failedAt: true,
          deadLetteredAt: true,
          processingAttempts: true,
          lastErrorCode: true,
          lastErrorMessage: true,
        },
      }),
    ]);

    return {
      page: parsed.page,
      pageSize: parsed.pageSize,
      total,
      items,
    };
  }

  async get(eventId: string) {
    const event = await this.prisma.webhookEvent.findUnique({
      where: { id: eventId },
      include: {
        attempts: { orderBy: { attemptNumber: 'asc' } },
        replayRequests: { orderBy: { createdAt: 'desc' } },
        orderProjection: true,
      },
    });
    if (!event) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Webhook event was not found.',
      });
    }

    return {
      ...event,
      replay: this.replayAvailability(event.status, event.signatureValid),
    };
  }

  async attempts(eventId: string) {
    await this.ensureExists(eventId);
    return this.prisma.processingAttempt.findMany({
      where: { webhookEventId: eventId },
      orderBy: { attemptNumber: 'asc' },
    });
  }

  async replay(eventId: string, body: unknown) {
    const input = replayRequestSchema.parse(body ?? {});
    const event = await this.prisma.webhookEvent.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Webhook event was not found.',
      });
    }

    const availability = this.replayAvailability(event.status, event.signatureValid);
    if (!availability.allowed) {
      if (event.status === WebhookEventStatus.PROCESSING) {
        throw new ConflictException({ code: availability.code, message: availability.message });
      }
      throw new SafeHttpException(availability.code, availability.message, HttpStatus.BAD_REQUEST);
    }

    const replayRequest = await this.prisma.$transaction(async (tx) => {
      const request = await tx.replayRequest.create({
        data: {
          webhookEventId: eventId,
          requestedBy: process.env.LOCAL_OPERATOR ?? 'local-admin',
          reason: input.reason ?? null,
        },
      });
      await tx.webhookEvent.update({
        where: { id: eventId },
        data: {
          status: WebhookEventStatus.QUEUED,
          failedAt: null,
          deadLetteredAt: null,
          lastErrorCode: null,
          lastErrorMessage: null,
        },
      });
      return request;
    });

    await this.queue.enqueue({ eventId, replayRequestId: replayRequest.id });

    return {
      replayRequestId: replayRequest.id,
      eventId,
      status: 'queued',
      mode: event.status === WebhookEventStatus.SUCCEEDED ? 'safe-idempotent-replay' : 'replay',
    };
  }

  private async ensureExists(eventId: string): Promise<void> {
    const exists = await this.prisma.webhookEvent.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Webhook event was not found.',
      });
    }
  }

  private replayAvailability(status: WebhookEventStatus, signatureValid: boolean) {
    if (!signatureValid) {
      return {
        allowed: false,
        code: 'REPLAY_SIGNATURE_INVALID',
        message: 'Invalid-signature events cannot be replayed.',
      };
    }
    if (status === WebhookEventStatus.PROCESSING) {
      return {
        allowed: false,
        code: 'REPLAY_EVENT_PROCESSING',
        message: 'Currently processing events cannot be replayed.',
      };
    }
    if (
      status === WebhookEventStatus.DEAD_LETTERED ||
      status === WebhookEventStatus.FAILED ||
      status === WebhookEventStatus.SUCCEEDED
    ) {
      return { allowed: true, code: 'REPLAY_ALLOWED', message: 'Replay is allowed.' };
    }
    if (status === WebhookEventStatus.RETRYING || status === WebhookEventStatus.QUEUED) {
      return {
        allowed: false,
        code: 'REPLAY_ALREADY_ACTIVE',
        message: 'Queued or retrying events are already active.',
      };
    }

    return {
      allowed: false,
      code: 'REPLAY_NOT_ALLOWED',
      message: 'Event status is not eligible for replay.',
    };
  }
}
