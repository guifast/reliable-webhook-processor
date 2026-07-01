import { sendWebhook } from './webhook-client';

sendWebhook({ type: 'demo.permanent_failure' }).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
