import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Provider = 'generic' | 'demo-commerce';
type DemoEventType =
  | 'order.created'
  | 'order.updated'
  | 'order.cancelled'
  | 'demo.transient_failure'
  | 'demo.permanent_failure'
  | 'demo.slow_processing';

function loadDotEnv(): void {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    return;
  }

  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      continue;
    }
    const [key, ...valueParts] = trimmed.split('=');
    process.env[key] ??= valueParts.join('=');
  }
}

function hmac(secret: string, input: string): string {
  return createHmac('sha256', secret).update(input).digest('hex');
}

export function createPayload(type: DemoEventType, eventId = `evt_${randomUUID()}`) {
  const suffix = eventId.slice(-8);
  return {
    id: eventId,
    type,
    data: {
      orderId: type.includes('failure') ? `ord_failure_${suffix}` : `ord_${suffix}`,
      customerEmail: `customer.${suffix}@example.com`,
      amount: type === 'order.cancelled' ? 0 : 129.9,
      currency: 'BRL',
      status: type === 'order.cancelled' ? 'cancelled' : 'paid',
    },
  };
}

export async function sendWebhook(input: {
  provider?: Provider;
  type: DemoEventType;
  eventId?: string;
  invalidSignature?: boolean;
  expired?: boolean;
}): Promise<void> {
  loadDotEnv();
  const provider = input.provider ?? 'generic';
  const apiBaseUrl = process.env.API_BASE_URL ?? 'http://localhost:3333';
  const payload = createPayload(input.type, input.eventId);
  const rawBody = JSON.stringify(payload);
  const timestamp = input.expired
    ? Math.floor(Date.now() / 1000) - 60 * 60
    : Math.floor(Date.now() / 1000);

  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };

  if (provider === 'generic') {
    const secret = process.env.GENERIC_WEBHOOK_SECRET ?? 'local_generic_webhook_secret_32_chars';
    const signature = hmac(secret, `${timestamp}.${rawBody}`);
    headers['x-webhook-id'] = payload.id;
    headers['x-webhook-timestamp'] = String(timestamp);
    headers['x-webhook-signature'] = input.invalidSignature ? 'sha256=00' : `sha256=${signature}`;
  } else {
    const secret =
      process.env.DEMO_COMMERCE_WEBHOOK_SECRET ?? 'local_demo_commerce_secret_32_chars';
    const signature = hmac(secret, `${rawBody}.${timestamp}`);
    headers['demo-id'] = payload.id;
    headers['demo-timestamp'] = String(timestamp);
    headers['demo-signature'] = input.invalidSignature ? 'v1=00' : `v1=${signature}`;
  }

  const response = await fetch(`${apiBaseUrl}/webhooks/${provider}`, {
    method: 'POST',
    headers,
    body: rawBody,
  });

  const body = (await response.json()) as unknown;
  console.log(
    JSON.stringify(
      {
        status: response.status,
        provider,
        type: payload.type,
        eventId: payload.id,
        response: body,
      },
      null,
      2,
    ),
  );
}
