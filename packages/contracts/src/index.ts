import { z } from 'zod';

export const eventStatusSchema = z.enum([
  'RECEIVED',
  'VERIFIED',
  'QUEUED',
  'PROCESSING',
  'SUCCEEDED',
  'RETRYING',
  'FAILED',
  'DEAD_LETTERED',
]);

export const attemptStatusSchema = z.enum(['STARTED', 'SUCCEEDED', 'FAILED']);

export const webhookProviderSchema = z.enum(['generic', 'demo-commerce']);

export const orderEventSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'order.created',
    'order.updated',
    'order.cancelled',
    'demo.transient_failure',
    'demo.permanent_failure',
    'demo.slow_processing',
  ]),
  data: z.object({
    orderId: z.string().min(1),
    customerEmail: z.string().email(),
    amount: z.number().nonnegative(),
    currency: z
      .string()
      .length(3)
      .transform((value) => value.toUpperCase()),
    status: z.string().min(1),
  }),
});

export const eventListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  provider: z.string().optional(),
  status: eventStatusSchema.optional(),
  eventType: z.string().optional(),
  externalEventId: z.string().optional(),
  receivedFrom: z.coerce.date().optional(),
  receivedTo: z.coerce.date().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const replayRequestSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});

export type EventStatus = z.infer<typeof eventStatusSchema>;
export type AttemptStatus = z.infer<typeof attemptStatusSchema>;
export type WebhookProvider = z.infer<typeof webhookProviderSchema>;
export type OrderEventPayload = z.infer<typeof orderEventSchema>;
export type EventListQuery = z.infer<typeof eventListQuerySchema>;
export type ReplayRequestInput = z.infer<typeof replayRequestSchema>;
