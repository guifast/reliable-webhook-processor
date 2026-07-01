import { describe, expect, it, beforeEach } from 'vitest';
import { GenericHmacProvider } from '../../src/providers/generic-hmac.provider';
import { DemoCommerceProvider } from '../../src/providers/demo-commerce.provider';
import { configureTestEnv } from '../helpers/env';
import { signGeneric, testPayload } from '../helpers/signing';

describe('providers', () => {
  beforeEach(() => configureTestEnv());

  it('verifies generic HMAC signatures and timestamp tolerance', () => {
    const provider = new GenericHmacProvider();
    const rawBody = Buffer.from(JSON.stringify(testPayload()));
    const headers = signGeneric(rawBody.toString('utf8'));
    expect(provider.verifySignature({ rawBody, headers, now: new Date() })).toEqual({ ok: true });

    const expired = signGeneric(rawBody.toString('utf8'), Math.floor(Date.now() / 1000) - 3600);
    expect(provider.verifySignature({ rawBody, headers: expired, now: new Date() })).toMatchObject({
      ok: false,
      code: 'SIGNATURE_TIMESTAMP_EXPIRED',
    });
  });

  it('normalizes supported demo commerce payloads', () => {
    const provider = new DemoCommerceProvider();
    const normalized = provider.normalize(testPayload('order.updated'));
    expect(normalized.eventType).toBe('order.updated');
    expect(normalized.externalEventId).toContain('evt_');
  });
});
