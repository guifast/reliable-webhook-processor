import { sendWebhook } from './webhook-client';

sendWebhook({ type: 'order.created', invalidSignature: true }).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
