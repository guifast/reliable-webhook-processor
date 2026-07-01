import { createHmac, randomUUID } from 'node:crypto';

export function testPayload(type = 'order.created', eventId = `evt_${randomUUID()}`) {
  return {
    id: eventId,
    type,
    data: {
      orderId: `ord_${eventId.slice(-8)}`,
      customerEmail: `customer.${eventId.slice(-8)}@example.com`,
      amount: 129.9,
      currency: 'BRL',
      status: 'paid',
    },
  };
}

export function signGeneric(rawBody: string, timestamp = Math.floor(Date.now() / 1000)) {
  const secret = process.env.GENERIC_WEBHOOK_SECRET ?? 'local_generic_webhook_secret_32_chars';
  const signature = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  return {
    'content-type': 'application/json',
    'x-webhook-timestamp': String(timestamp),
    'x-webhook-signature': `sha256=${signature}`,
  };
}
