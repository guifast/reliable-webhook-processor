import { sendWebhook } from './webhook-client';

sendWebhook({ type: 'order.created' }).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
