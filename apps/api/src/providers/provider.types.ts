import { OrderEventPayload } from '@rwp/contracts';
import { type IncomingHttpHeaders } from 'node:http';

export type SignatureVerificationResult =
  { ok: true } | { ok: false; code: string; message: string };

export type NormalizedWebhook = {
  externalEventId: string;
  eventType: string;
  payload: OrderEventPayload;
};

export interface WebhookProviderAdapter {
  readonly name: string;
  verifySignature(input: {
    rawBody: Buffer;
    headers: IncomingHttpHeaders;
    now: Date;
  }): SignatureVerificationResult;
  normalize(payload: unknown, headers: IncomingHttpHeaders): NormalizedWebhook;
}
