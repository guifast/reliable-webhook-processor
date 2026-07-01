import { Injectable } from '@nestjs/common';
import { Prisma, WebhookEvent } from '@prisma/client';
import { orderEventSchema } from '@rwp/contracts';
import { ProcessingError } from '../retries/retry-policy';

@Injectable()
export class OrderProjectorService {
  async apply(
    tx: Prisma.TransactionClient,
    event: Pick<WebhookEvent, 'id' | 'provider' | 'eventType' | 'payload'>,
  ): Promise<void> {
    const payload = orderEventSchema.parse(event.payload);

    if (payload.type === 'demo.permanent_failure') {
      throw new ProcessingError(
        'DEMO_PERMANENT_FAILURE',
        'Development-only permanent failure event.',
        'NON_RETRYABLE',
      );
    }

    if (payload.type === 'demo.transient_failure') {
      const current = await tx.processingAttempt.count({ where: { webhookEventId: event.id } });
      if (current < 3) {
        throw new ProcessingError(
          'DEMO_TRANSIENT_FAILURE',
          'Development-only transient failure.',
          'RETRYABLE',
        );
      }
    }

    if (payload.type === 'demo.slow_processing') {
      await new Promise((resolve) => setTimeout(resolve, 750));
    }

    if (payload.type === 'order.cancelled') {
      await tx.orderProjection.upsert({
        where: {
          provider_externalOrderId: {
            provider: event.provider,
            externalOrderId: payload.data.orderId,
          },
        },
        create: {
          provider: event.provider,
          externalOrderId: payload.data.orderId,
          customerEmail: payload.data.customerEmail,
          amount: payload.data.amount,
          currency: payload.data.currency,
          status: 'cancelled',
          sourceEventId: event.id,
        },
        update: {
          customerEmail: payload.data.customerEmail,
          amount: payload.data.amount,
          currency: payload.data.currency,
          status: 'cancelled',
        },
      });
      return;
    }

    await tx.orderProjection.upsert({
      where: {
        provider_externalOrderId: {
          provider: event.provider,
          externalOrderId: payload.data.orderId,
        },
      },
      create: {
        provider: event.provider,
        externalOrderId: payload.data.orderId,
        customerEmail: payload.data.customerEmail,
        amount: payload.data.amount,
        currency: payload.data.currency,
        status: payload.data.status,
        sourceEventId: event.id,
      },
      update: {
        customerEmail: payload.data.customerEmail,
        amount: payload.data.amount,
        currency: payload.data.currency,
        status: payload.data.status,
      },
    });
  }
}
