import { Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma, WebhookEventStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

const allowedTransitions: Record<WebhookEventStatus, WebhookEventStatus[]> = {
  RECEIVED: ['VERIFIED', 'FAILED'],
  VERIFIED: ['QUEUED', 'FAILED'],
  QUEUED: ['PROCESSING', 'FAILED'],
  PROCESSING: ['SUCCEEDED', 'RETRYING', 'FAILED', 'DEAD_LETTERED'],
  RETRYING: ['QUEUED', 'PROCESSING', 'DEAD_LETTERED'],
  FAILED: ['QUEUED', 'DEAD_LETTERED'],
  DEAD_LETTERED: ['QUEUED'],
  SUCCEEDED: ['QUEUED'],
};

@Injectable()
export class StatusTransitionService {
  private readonly logger = new Logger(StatusTransitionService.name);

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async transition(
    eventId: string,
    next: WebhookEventStatus,
    data: Prisma.WebhookEventUpdateInput = {},
  ): Promise<void> {
    const event = await this.prisma.webhookEvent.findUniqueOrThrow({
      where: { id: eventId },
      select: { id: true, status: true, provider: true, externalEventId: true, eventType: true },
    });

    if (!allowedTransitions[event.status].includes(next)) {
      throw new Error(`Invalid event transition from ${event.status} to ${next}`);
    }

    await this.prisma.webhookEvent.update({
      where: { id: eventId },
      data: { ...data, status: next },
    });

    this.logger.log({
      message: 'webhook_event_status_transition',
      eventId,
      externalEventId: event.externalEventId,
      provider: event.provider,
      eventType: event.eventType,
      from: event.status,
      to: next,
    });
  }
}
