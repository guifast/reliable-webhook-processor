import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma, WebhookEventStatus } from '@prisma/client';
import { type Request } from 'express';

import { sha256Hex } from '../common/crypto';
import { sanitizeHeaders } from '../common/header-sanitizer';
import { SafeHttpException } from '../common/safe-http-exception';
import { PrismaService } from '../database/prisma.service';
import { ProviderPayloadError } from '../providers/provider-errors';
import { ProvidersService } from '../providers/providers.service';
import { QueueService } from '../processing/queue.service';

type IngestResult = {
  statusCode: 200 | 202;
  body: {
    eventId: string;
    status: 'accepted' | 'duplicate';
  };
};

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @Inject(ProvidersService)
    private readonly providers: ProvidersService,
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
    @Inject(QueueService)
    private readonly queue: QueueService,
  ) {}

  async ingest(providerName: string, request: Request): Promise<IngestResult> {
    const provider = this.providers.resolve(providerName);
    if (!provider) {
      throw new SafeHttpException(
        'PROVIDER_UNKNOWN',
        'Webhook provider is not configured.',
        HttpStatus.NOT_FOUND,
      );
    }

    const rawBody = request.rawBody;
    if (!rawBody) {
      throw new SafeHttpException(
        'RAW_BODY_MISSING',
        'Raw request body was not captured.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const verification = provider.verifySignature({
      rawBody,
      headers: request.headers,
      now: new Date(),
    });
    if (!verification.ok) {
      this.logger.warn({
        message: 'webhook_signature_rejected',
        provider: providerName,
        code: verification.code,
        requestId: request.requestId,
      });
      throw new SafeHttpException(verification.code, verification.message, HttpStatus.UNAUTHORIZED);
    }

    let normalized;
    try {
      normalized = provider.normalize(request.body, request.headers);
    } catch (error: unknown) {
      if (error instanceof ProviderPayloadError) {
        throw new SafeHttpException(error.code, error.message, HttpStatus.BAD_REQUEST);
      }
      throw error;
    }

    const headers = sanitizeHeaders(request.headers);
    const payloadHash = sha256Hex(rawBody);

    try {
      const event = await this.prisma.webhookEvent.create({
        data: {
          provider: provider.name,
          externalEventId: normalized.externalEventId,
          eventType: normalized.eventType,
          status: WebhookEventStatus.QUEUED,
          signatureValid: true,
          payload: normalized.payload,
          payloadHash,
          headers,
        },
      });
      await this.queue.enqueue({ eventId: event.id });
      this.logger.log({
        message: 'webhook_event_accepted',
        eventId: event.id,
        externalEventId: event.externalEventId,
        provider: event.provider,
        eventType: event.eventType,
        requestId: request.requestId,
      });
      return { statusCode: 202, body: { eventId: event.id, status: 'accepted' } };
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) {
        const event = await this.prisma.webhookEvent.findUniqueOrThrow({
          where: {
            provider_externalEventId: {
              provider: provider.name,
              externalEventId: normalized.externalEventId,
            },
          },
          select: { id: true },
        });
        this.logger.log({
          message: 'webhook_event_duplicate',
          eventId: event.id,
          externalEventId: normalized.externalEventId,
          provider: provider.name,
          requestId: request.requestId,
        });
        return { statusCode: 200, body: { eventId: event.id, status: 'duplicate' } };
      }
      throw error;
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
  }
}
