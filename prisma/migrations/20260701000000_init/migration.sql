CREATE TYPE "WebhookEventStatus" AS ENUM (
  'RECEIVED',
  'VERIFIED',
  'QUEUED',
  'PROCESSING',
  'SUCCEEDED',
  'RETRYING',
  'FAILED',
  'DEAD_LETTERED'
);

CREATE TYPE "ProcessingAttemptStatus" AS ENUM (
  'STARTED',
  'SUCCEEDED',
  'FAILED'
);

CREATE TABLE "webhook_events" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "externalEventId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "status" "WebhookEventStatus" NOT NULL DEFAULT 'RECEIVED',
  "signatureValid" BOOLEAN NOT NULL,
  "payload" JSONB NOT NULL,
  "payloadHash" TEXT NOT NULL,
  "headers" JSONB NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "failedAt" TIMESTAMP(3),
  "deadLetteredAt" TIMESTAMP(3),
  "lastErrorCode" TEXT,
  "lastErrorMessage" TEXT,
  "processingAttempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "processing_attempts" (
  "id" TEXT NOT NULL,
  "webhookEventId" TEXT NOT NULL,
  "attemptNumber" INTEGER NOT NULL,
  "status" "ProcessingAttemptStatus" NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "durationMs" INTEGER,
  "errorCode" TEXT,
  "errorMessage" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "processing_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "replay_requests" (
  "id" TEXT NOT NULL,
  "webhookEventId" TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "replay_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_projections" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "externalOrderId" TEXT NOT NULL,
  "customerEmail" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "sourceEventId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "order_projections_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "webhook_events_provider_externalEventId_key"
  ON "webhook_events"("provider", "externalEventId");
CREATE INDEX "webhook_events_status_idx" ON "webhook_events"("status");
CREATE INDEX "webhook_events_provider_idx" ON "webhook_events"("provider");
CREATE INDEX "webhook_events_eventType_idx" ON "webhook_events"("eventType");
CREATE INDEX "webhook_events_receivedAt_idx" ON "webhook_events"("receivedAt");
CREATE INDEX "webhook_events_status_receivedAt_idx" ON "webhook_events"("status", "receivedAt");

CREATE UNIQUE INDEX "processing_attempts_webhookEventId_attemptNumber_key"
  ON "processing_attempts"("webhookEventId", "attemptNumber");
CREATE INDEX "processing_attempts_webhookEventId_idx" ON "processing_attempts"("webhookEventId");
CREATE INDEX "processing_attempts_status_idx" ON "processing_attempts"("status");

CREATE INDEX "replay_requests_webhookEventId_idx" ON "replay_requests"("webhookEventId");

CREATE UNIQUE INDEX "order_projections_sourceEventId_key" ON "order_projections"("sourceEventId");
CREATE UNIQUE INDEX "order_projections_provider_externalOrderId_key"
  ON "order_projections"("provider", "externalOrderId");
CREATE INDEX "order_projections_provider_idx" ON "order_projections"("provider");
CREATE INDEX "order_projections_externalOrderId_idx" ON "order_projections"("externalOrderId");

ALTER TABLE "processing_attempts"
  ADD CONSTRAINT "processing_attempts_webhookEventId_fkey"
  FOREIGN KEY ("webhookEventId") REFERENCES "webhook_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "replay_requests"
  ADD CONSTRAINT "replay_requests_webhookEventId_fkey"
  FOREIGN KEY ("webhookEventId") REFERENCES "webhook_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_projections"
  ADD CONSTRAINT "order_projections_sourceEventId_fkey"
  FOREIGN KEY ("sourceEventId") REFERENCES "webhook_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
