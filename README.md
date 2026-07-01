# Reliable Webhook Processor

A production-oriented reference implementation for receiving, validating, processing, retrying,
and replaying webhook events safely.

This repository is an independent reference implementation created for technical demonstration. It
does not contain proprietary source code from commercial products.

## Live demo

This project is designed as a local-first technical reference implementation. A public deployment is
not required to explore the architecture, tests, retry behavior, and webhook-processing flow.

## Project overview

The system accepts signed webhooks, verifies provider-specific signatures using the raw request body,
persists events in PostgreSQL, enqueues durable jobs with pg-boss, processes events asynchronously,
records attempts, retries transient failures, moves exhausted events to dead-letter state, and allows
manual replay through a local console or API.

## Why webhook reliability matters

Webhook delivery is usually at-least-once. Providers may retry, send duplicates, arrive out of order,
or hit temporary dependency failures. A reliable receiver must verify the sender, return quickly,
persist before processing, make side effects idempotent, and expose enough history to debug failures.

## Architecture

```mermaid
flowchart TD
  Provider["External Provider"] --> API["Webhook API"]
  API --> Verify["Signature Verification"]
  Verify --> Persist["Persist Event"]
  Persist --> Queue["PostgreSQL Job Queue"]
  Queue --> Worker["Background Worker"]
  Worker --> Handler["Provider Event Handler"]
  Handler --> Projection["Business Projection"]
  Worker --> Attempts["Processing Attempts"]
  Worker --> Retry["Retry with Backoff"]
  Retry --> Worker
  Retry --> DLQ["Dead Letter"]
  DLQ --> Replay["Manual Replay"]
  Replay --> Queue
```

## Core features

- Raw-body HMAC verification with timing-safe comparison.
- Provider-specific secrets and timestamp tolerance.
- Idempotent event persistence with `provider + externalEventId` uniqueness.
- Durable PostgreSQL-backed queue through pg-boss.
- Attempt history with safe error codes and messages.
- Retry classification, exponential-style backoff and jitter.
- Dead-letter workflow and replay audit records.
- Local Next.js console for inspection and replay.
- Swagger docs at `/docs`.

## Technology stack

TypeScript, Node.js, NestJS, PostgreSQL, Prisma, pg-boss, Zod, Vitest, Supertest, Docker Compose,
Next.js, Pino-compatible structured logging, ESLint and Prettier.

## Event lifecycle

Main path: `RECEIVED -> VERIFIED -> QUEUED -> PROCESSING -> SUCCEEDED`.

Failure path: `PROCESSING -> RETRYING -> QUEUED -> PROCESSING -> DEAD_LETTERED`.

Replay path: `DEAD_LETTERED -> QUEUED -> PROCESSING`.

The implementation does not allow arbitrary status mutation.

## Signature verification

Generic provider headers:

- `x-webhook-timestamp`
- `x-webhook-signature`
- signature payload: `timestamp.rawBody`

Demo Commerce provider headers:

- `demo-timestamp`
- `demo-signature`
- signature payload: `rawBody.timestamp`

Secrets and signatures are never logged or persisted.

## Idempotency strategy

Idempotency is enforced by database constraints, transactional writes, safe duplicate responses,
idempotent processing logic, and a unique business projection identity.

## Retry strategy

Transient failures are retried up to three processing attempts with backoff and jitter. Permanent
failures are not retried indefinitely.

Development-only demo events:

- `demo.transient_failure`: fails twice, succeeds on the third attempt.
- `demo.permanent_failure`: moves to dead-letter.
- `demo.slow_processing`: simulates long-running processing safely.

## Dead-letter workflow

Dead-lettered events remain stored with attempts and safe error details. They can be manually
replayed through `POST /events/:eventId/replay`.

## Provider abstraction

Providers own signature rules, timestamp validation, event ID extraction, event type extraction and
payload normalization. The included providers are demo adapters only and do not claim official
compatibility with Stripe, GitHub, Shopify or any commercial provider.

## API overview

- `POST /webhooks/:provider`
- `GET /events`
- `GET /events/:eventId`
- `GET /events/:eventId/attempts`
- `POST /events/:eventId/replay`
- `GET /metrics/summary`
- `GET /health`
- `GET /health/ready`
- `GET /docs`

## Local setup

```bash
pnpm install
cp .env.example .env
docker compose up -d postgres
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

API: `http://localhost:3333`

Console: `http://localhost:3334`

Swagger: `http://localhost:3333/docs`

PostgreSQL: `localhost:15442`

Stop containers:

```bash
docker compose down
```

Reset database:

```bash
pnpm db:reset
```

Inspect pg-boss jobs:

```bash
docker compose exec postgres psql -U rwp -d reliable_webhooks -c 'select name, state, retrycount from pgboss.job;'
```

## Environment variables

See `.env.example`. Local placeholders are intentionally safe and must be replaced for any real
environment.

## Database migrations

Prisma schema and SQL migration live in `prisma/`. The core tables are `webhook_events`,
`processing_attempts`, `replay_requests` and `order_projections`.

## Docker

`docker-compose.yml` supports PostgreSQL-only development and full API/worker/console containers.
For local iteration, start only PostgreSQL and run apps with pnpm.

## Webhook simulator

```bash
pnpm webhook:valid
pnpm webhook:duplicate
pnpm webhook:invalid-signature
pnpm webhook:expired
pnpm webhook:transient-failure
pnpm webhook:permanent-failure
```

## Testing

```bash
pnpm test
pnpm test:integration
pnpm test:e2e
```

Integration and E2E tests require PostgreSQL and migrations.

## Quality commands

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

## Security decisions

The project uses raw-body signature verification, timing-safe comparison, timestamp tolerance,
payload limits, rate limiting, Helmet, CORS, request IDs, safe error responses and sensitive-header
filtering. See `SECURITY.md` and `docs/security.md`.

## Trade-offs

- The console is local-only and intentionally unauthenticated.
- The queue is PostgreSQL-backed to keep the architecture small and reproducible.
- Retry scheduling is implemented in application code while pg-boss provides durable job storage.
- Demo providers are intentionally generic and not official third-party integrations.

## Known limitations

- No public deployment is included.
- No multi-tenant auth or user management.
- No Prometheus exporter.
- No provider-specific production certification.

## Screenshots

Screenshots should be captured locally after running the simulator scripts. See
`docs/SCREENSHOTS.md`.

## Demo walkthrough

See `docs/DEMO.md` for a 60-120 second recording plan.

## Project structure

```text
apps/api      NestJS API, worker, providers, processing and tests
apps/console  Local Next.js inspection console
packages      Shared config, contracts and TypeScript config
prisma        Schema, migration and seed
scripts       Local webhook simulator scripts
docs          Architecture and operational documentation
```

## Roadmap

- Add more provider adapters.
- Add a compact queue inspection page.
- Add OpenTelemetry tracing when it is implemented properly.

## Contributing

See `CONTRIBUTING.md`.

## License

MIT. Copyright 2026 Guilherme Fath.
