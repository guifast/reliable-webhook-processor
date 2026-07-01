import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { INestApplication } from '@nestjs/common';

import { PrismaService } from '../../src/database/prisma.service';
import { ProcessingService } from '../../src/processing/processing.service';
import { configureTestEnv } from '../helpers/env';
import { cleanDatabase, createTestApp } from '../helpers/test-app';
import { signGeneric, testPayload } from '../helpers/signing';

configureTestEnv();

describe('e2e webhook processing', () => {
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

  it('runs a full valid webhook flow and duplicate replay-safe delivery', async () => {
    const payload = testPayload('order.created', 'evt_e2e_valid');
    const rawBody = JSON.stringify(payload);

    const accepted = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(202);

    await processing.process(accepted.body.eventId as string);

    const event = await request(app.getHttpServer())
      .get(`/events/${accepted.body.eventId as string}`)
      .expect(200);
    expect(event.body.status).toBe('SUCCEEDED');

    const duplicate = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(200);
    expect(duplicate.body.status).toBe('duplicate');
    expect(await prisma.webhookEvent.count()).toBe(1);
    expect(await prisma.orderProjection.count()).toBe(1);
  });

  it('runs a transient failure flow through attempts to success', async () => {
    const payload = testPayload('demo.transient_failure', 'evt_e2e_transient');
    const rawBody = JSON.stringify(payload);

    const accepted = await request(app.getHttpServer())
      .post('/webhooks/generic')
      .set(signGeneric(rawBody))
      .send(rawBody)
      .expect(202);

    await processing.process(accepted.body.eventId as string);
    await processing.process(accepted.body.eventId as string);
    await processing.process(accepted.body.eventId as string);

    const attempts = await request(app.getHttpServer())
      .get(`/events/${accepted.body.eventId as string}/attempts`)
      .expect(200);
    expect(attempts.body).toHaveLength(3);

    const event = await prisma.webhookEvent.findUniqueOrThrow({
      where: { id: accepted.body.eventId as string },
    });
    expect(event.status).toBe('SUCCEEDED');
  });
});
