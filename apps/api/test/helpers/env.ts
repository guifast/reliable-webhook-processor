export function configureTestEnv(): void {
  process.env.NODE_ENV = 'test';
  process.env.PORT = '3333';
  process.env.CONSOLE_PORT = '3334';
  process.env.DATABASE_URL ??=
    'postgresql://rwp:rwp_local_password@localhost:15442/reliable_webhooks?schema=public';
  process.env.API_BASE_URL = 'http://localhost:3333';
  process.env.CONSOLE_BASE_URL = 'http://localhost:3334';
  process.env.GENERIC_WEBHOOK_SECRET = 'local_generic_webhook_secret_32_chars';
  process.env.DEMO_COMMERCE_WEBHOOK_SECRET = 'local_demo_commerce_secret_32_chars';
  process.env.WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = '300';
  process.env.WEBHOOK_MAX_PAYLOAD_BYTES = '1048576';
  process.env.RATE_LIMIT_TTL_SECONDS = '60';
  process.env.RATE_LIMIT_MAX = '1000';
  process.env.WORKER_CONCURRENCY = '2';
  process.env.WORKER_JOB_TIMEOUT_MS = '15000';
  process.env.LOCAL_OPERATOR = 'local-admin';
  process.env.LOG_LEVEL = 'silent';
}
