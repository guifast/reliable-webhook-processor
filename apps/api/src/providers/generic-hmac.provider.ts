import { Injectable } from '@nestjs/common';
import { safeEnv } from '@rwp/config';
import { orderEventSchema } from '@rwp/contracts';

import { hmacSha256Hex, timingSafeCompareHex } from '../common/crypto';
import { parseTimestamp, readHeader } from './header-utils';
import { ProviderPayloadError } from './provider-errors';
import {
  NormalizedWebhook,
  SignatureVerificationResult,
  WebhookProviderAdapter,
} from './provider.types';

@Injectable()
export class GenericHmacProvider implements WebhookProviderAdapter {
  readonly name = 'generic';
  private readonly env = safeEnv();

  verifySignature(input: {
    rawBody: Buffer;
    headers: Record<string, string | string[] | undefined>;
    now: Date;
  }): SignatureVerificationResult {
    const timestamp = parseTimestamp(readHeader(input.headers, 'x-webhook-timestamp'));
    const signature = readHeader(input.headers, 'x-webhook-signature');

    if (!timestamp || !signature) {
      return {
        ok: false,
        code: 'SIGNATURE_HEADERS_MISSING',
        message: 'Required signature headers are missing.',
      };
    }

    const ageSeconds = Math.abs(Math.floor(input.now.getTime() / 1000) - timestamp);
    if (ageSeconds > this.env.WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS) {
      return {
        ok: false,
        code: 'SIGNATURE_TIMESTAMP_EXPIRED',
        message: 'Webhook timestamp is outside tolerance.',
      };
    }

    const signatureHex = signature.startsWith('sha256=')
      ? signature.slice('sha256='.length)
      : signature;
    const expected = hmacSha256Hex(
      this.env.GENERIC_WEBHOOK_SECRET,
      `${timestamp}.${input.rawBody.toString('utf8')}`,
    );

    if (!timingSafeCompareHex(expected, signatureHex)) {
      return { ok: false, code: 'SIGNATURE_INVALID', message: 'Webhook signature is invalid.' };
    }

    return { ok: true };
  }

  normalize(payload: unknown): NormalizedWebhook {
    const parsed = orderEventSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ProviderPayloadError(
        'PAYLOAD_MALFORMED',
        'Payload does not match the generic provider schema.',
      );
    }

    return {
      externalEventId: parsed.data.id,
      eventType: parsed.data.type,
      payload: parsed.data,
    };
  }
}
