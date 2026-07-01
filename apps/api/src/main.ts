import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { safeEnv } from '@rwp/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';

import { AppModule } from './app.module';
import { HttpErrorFilter } from './common/http-error.filter';

declare module 'http' {
  interface IncomingMessage {
    requestId?: string;
    rawBody?: Buffer;
  }
}

async function bootstrap(): Promise<void> {
  const env = safeEnv();
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  app.use(helmet());
  app.enableCors({
    origin: [env.CONSOLE_BASE_URL],
    methods: ['GET', 'POST'],
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = req.header('x-request-id') ?? randomUUID();
    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  });

  app.use(
    pinoHttp({
      level: env.LOG_LEVEL,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers.x-webhook-signature',
          'req.headers.demo-signature',
        ],
        censor: '[redacted]',
      },
      customProps: (req) => ({ requestId: req.requestId }),
    }),
  );

  app.use(
    express.json({
      limit: env.WEBHOOK_MAX_PAYLOAD_BYTES,
      verify: (req, _res, buffer) => {
        req.rawBody = Buffer.from(buffer);
      },
    }),
  );

  app.useGlobalFilters(new HttpErrorFilter());

  const config = new DocumentBuilder()
    .setTitle('Reliable Webhook Processor')
    .setDescription('Local API for durable webhook ingestion, processing and replay.')
    .setVersion('0.1.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(env.PORT);
}

void bootstrap();
