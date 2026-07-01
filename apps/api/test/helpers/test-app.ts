import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import express, { type NextFunction, type Request, type Response } from 'express';

import { AppModule } from '../../src/app.module';
import { HttpErrorFilter } from '../../src/common/http-error.filter';
import { PrismaService } from '../../src/database/prisma.service';

export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ bodyParser: false });
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.requestId = 'test-request';
    next();
  });
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buffer) => {
        req.rawBody = Buffer.from(buffer);
      },
    }),
  );
  app.useGlobalFilters(new HttpErrorFilter());
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

export async function cleanDatabase(prisma: PrismaService): Promise<void> {
  await prisma.processingAttempt.deleteMany();
  await prisma.replayRequest.deleteMany();
  await prisma.orderProjection.deleteMany();
  await prisma.webhookEvent.deleteMany();
}
