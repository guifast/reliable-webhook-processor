import { Inject, Injectable, Logger } from '@nestjs/common';
import { WebhookEventStatus } from '@prisma/client';

import { StatusTransitionService } from '../common/status-transition';
import { PrismaService } from '../database/prisma.service';
import {
  maxProcessingAttempts,
  retryDelaySeconds,
  safeProcessingError,
} from '../retries/retry-policy';
import { OrderProjectorService } from './order-projector.service';
import { QueueService } from './queue.service';

@Injectable()
export class ProcessingService {
  private readonly logger = new Logger(ProcessingService.name);

  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
    @Inject(OrderProjectorService)
    private readonly projector: OrderProjectorService,
    @Inject(QueueService)
    private readonly queue: QueueService,
    @Inject(StatusTransitionService)
    private readonly transitions: StatusTransitionService,
  ) {}

  async process(eventId: string, replayRequestId?: string): Promise<void> {
    const startedAt = Date.now();
    const event = await this.prisma.webhookEvent.findUniqueOrThrow({ where: { id: eventId } });

    if (
      event.status !== WebhookEventStatus.QUEUED &&
      event.status !== WebhookEventStatus.RETRYING
    ) {
      this.logger.warn({
        message: 'event_not_eligible_for_processing',
        eventId,
        status: event.status,
      });
      return;
    }

    const attemptNumber = event.processingAttempts + 1;
    const attempt = await this.prisma.$transaction(async (tx) => {
      await tx.webhookEvent.update({
        where: { id: eventId },
        data: { status: WebhookEventStatus.PROCESSING, processingAttempts: { increment: 1 } },
      });
      return tx.processingAttempt.create({
        data: {
          webhookEventId: eventId,
          attemptNumber,
          status: 'STARTED',
        },
      });
    });

    try {
      await this.prisma.$transaction(async (tx) => {
        const locked = await tx.webhookEvent.findUniqueOrThrow({ where: { id: eventId } });
        await this.projector.apply(tx, locked);
        await tx.processingAttempt.update({
          where: { id: attempt.id },
          data: {
            status: 'SUCCEEDED',
            finishedAt: new Date(),
            durationMs: Date.now() - startedAt,
          },
        });
        await tx.webhookEvent.update({
          where: { id: eventId },
          data: {
            status: WebhookEventStatus.SUCCEEDED,
            processedAt: new Date(),
            failedAt: null,
            deadLetteredAt: null,
            lastErrorCode: null,
            lastErrorMessage: null,
          },
        });
        if (replayRequestId) {
          await tx.replayRequest.update({
            where: { id: replayRequestId },
            data: { completedAt: new Date() },
          });
        }
      });
      this.logger.log({
        message: 'event_processed',
        eventId,
        attemptNumber,
        duration: Date.now() - startedAt,
      });
    } catch (error: unknown) {
      await this.handleFailure(eventId, attempt.id, attemptNumber, startedAt, error);
    }
  }

  private async handleFailure(
    eventId: string,
    attemptId: string,
    attemptNumber: number,
    startedAt: number,
    error: unknown,
  ): Promise<void> {
    const safeError = safeProcessingError(error);
    const shouldRetry = safeError.retryable && attemptNumber < maxProcessingAttempts;

    await this.prisma.processingAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'FAILED',
        finishedAt: new Date(),
        durationMs: Date.now() - startedAt,
        errorCode: safeError.code,
        errorMessage: safeError.message,
      },
    });

    if (shouldRetry) {
      const delaySeconds = retryDelaySeconds(attemptNumber);
      await this.transitions.transition(eventId, WebhookEventStatus.RETRYING, {
        failedAt: new Date(),
        lastErrorCode: safeError.code,
        lastErrorMessage: safeError.message,
      });
      await this.transitions.transition(eventId, WebhookEventStatus.QUEUED);
      await this.queue.enqueue({ eventId }, delaySeconds);
      this.logger.warn({
        message: 'event_retry_scheduled',
        eventId,
        attemptNumber,
        delaySeconds,
        code: safeError.code,
      });
      return;
    }

    await this.transitions.transition(eventId, WebhookEventStatus.DEAD_LETTERED, {
      failedAt: new Date(),
      deadLetteredAt: new Date(),
      lastErrorCode: safeError.code,
      lastErrorMessage: safeError.message,
    });
    this.logger.warn({
      message: 'event_dead_lettered',
      eventId,
      attemptNumber,
      code: safeError.code,
    });
  }
}
