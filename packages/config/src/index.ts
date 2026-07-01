import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  CONSOLE_PORT: z.coerce.number().int().positive().default(3334),
  DATABASE_URL: z.string().url(),
  API_BASE_URL: z.string().url().default('http://localhost:3333'),
  CONSOLE_BASE_URL: z.string().url().default('http://localhost:3334'),
  GENERIC_WEBHOOK_SECRET: z.string().min(16),
  DEMO_COMMERCE_WEBHOOK_SECRET: z.string().min(16),
  WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS: z.coerce.number().int().positive().default(300),
  WEBHOOK_MAX_PAYLOAD_BYTES: z.coerce.number().int().positive().default(1_048_576),
  RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(4),
  WORKER_JOB_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  LOCAL_OPERATOR: z.string().min(1).default('local-admin'),
  LOG_LEVEL: z.string().default('info'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(input: NodeJS.ProcessEnv = process.env): AppEnv {
  return envSchema.parse(input);
}

export function safeEnv(input: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration: ${details.join('; ')}`);
  }

  return parsed.data;
}
