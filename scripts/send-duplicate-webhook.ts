import { sendWebhook } from './webhook-client';

async function main(): Promise<void> {
  const eventId = 'evt_duplicate_demo_order_created';
  await sendWebhook({ type: 'order.created', eventId });
  await sendWebhook({ type: 'order.created', eventId });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
