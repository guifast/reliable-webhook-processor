import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { INestApplication } from '@nestjs/common';

import { PrismaService } from '../../src/database/prisma.service';
import { ProcessingService } from '../../src/processing/processing.service';
import { configureTestEnv } from '../helpers/env';
import { cleanDatabase, createTestApp } from '../helpers/test-app';
import { signGeneric, testPayload } from '../helpers/signing';

configureTestEnv();

describe('webhook integration flow', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let processing: ProcessingService;

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    prisma = created.prisma;
    processing = app.get(ProcessingService);
  });

  beforeEach(async () => {
    await cleanDatabase(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts, persists, queues and processes a valid webhook', async () => {
    const payload = testPayload('order.created');
    const rawBody = JSON.stringify(payload);

    const response = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(202);

    const event = await prisma.webhookEvent.findUniqueOrThrow({
      where: { id: response.body.eventId as string },
    });
    expect(event.status).toBe('QUEUED');

    await processing.process(event.id);

    const processed = await prisma.webhookEvent.findUniqueOrThrow({ where: { id: event.id } });
    const projection = await prisma.orderProjection.findUniqueOrThrow({
      where: {
        provider_externalOrderId: {
          provider: 'generic',
          externalOrderId: payload.data.orderId,
        },
      },
    });
    const attempts = await prisma.processingAttempt.findMany({
      where: { webhookEventId: event.id },
    });

    expect(processed.status).toBe('SUCCEEDED');
    expect(projection.externalOrderId).toBe(payload.data.orderId);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]?.status).toBe('SUCCEEDED');
  });

  it('rejects invalid signatures, expired timestamps, malformed payloads and unknown providers', async () => {
    const payload = testPayload('order.created');
    const rawBody = JSON.stringify(payload);

    await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set({ ...signGeneric(rawBody), 'x-webhook-signature': 'sha256=00' })
      .send(rawBody)
      .expect(401);

    await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody, Math.floor(Date.now() / 1000) - 3600))
      .send(rawBody)
      .expect(401);

    const malformed = JSON.stringify({ id: 'evt_bad', type: 'order.created', data: {} });
    await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(malformed))
      .send(malformed)
      .expect(400);

    await request(app.getHttpServer())
      .post('/webhooks/missing-provider')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(404);

    expect(await prisma.webhookEvent.count()).toBe(0);
  });

  it('keeps duplicate delivery idempotent', async () => {
    const payload = testPayload('order.created', 'evt_duplicate_integration');
    const rawBody = JSON.stringify(payload);

    const first = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(202);
    await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(200);

    await processing.process(first.body.eventId as string);
    await processing.process(first.body.eventId as string);

    expect(await prisma.webhookEvent.count()).toBe(1);
    expect(await prisma.orderProjection.count()).toBe(1);
  });

  it('retries transient failures and dead-letters permanent failures', async () => {
    const transient = testPayload('demo.transient_failure');
    const transientRaw = JSON.stringify(transient);
    const transientResponse = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(transientRaw))
      .send(transientRaw)
      .expect(202);

    await processing.process(transientResponse.body.eventId as string);
    await processing.process(transientResponse.body.eventId as string);
    await processing.process(transientResponse.body.eventId as string);

    const transientEvent = await prisma.webhookEvent.findUniqueOrThrow({
      where: { id: transientResponse.body.eventId as string },
    });
    expect(transientEvent.status).toBe('SUCCEEDED');
    expect(
      await prisma.processingAttempt.count({ where: { webhookEventId: transientEvent.id } }),
    ).toBe(3);

    const permanent = testPayload('demo.permanent_failure');
    const permanentRaw = JSON.stringify(permanent);
    const permanentResponse = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(permanentRaw))
      .send(permanentRaw)
      .expect(202);

    await processing.process(permanentResponse.body.eventId as string);
    const permanentEvent = await prisma.webhookEvent.findUniqueOrThrow({
      where: { id: permanentResponse.body.eventId as string },
    });
    expect(permanentEvent.status).toBe('DEAD_LETTERED');
  });

  it('allows dead-letter replay and blocks currently processing replay', async () => {
    const permanent = testPayload('demo.permanent_failure');
    const permanentRaw = JSON.stringify(permanent);
    const permanentResponse = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(permanentRaw))
      .send(permanentRaw)
      .expect(202);
    await processing.process(permanentResponse.body.eventId as string);

    await request(app.getHttpServer())
      .post(`/events/${permanentResponse.body.eventId as string}/replay`)
      .send({ reason: 'Dependency recovered' })
      .expect(201);

    const event = await prisma.webhookEvent.update({
      where: { id: permanentResponse.body.eventId as string },
      data: { status: 'PROCESSING' },
    });

    await request(app.getHttpServer()).post(`/events/${event.id}/replay`).send({}).expect(409);
  });

  it('readiness reports dependencies when database and queue are available', async () => {
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });
});
