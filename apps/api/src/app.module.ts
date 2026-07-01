import './config/load-env';

import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { safeEnv } from '@rwp/config';

import { DatabaseModule } from './database/database.module';
import { EventsModule } from './events/events.module';
import { HealthModule } from './health/health.module';
import { MetricsModule } from './metrics/metrics.module';
import { ProcessingModule } from './processing/processing.module';
import { ProvidersModule } from './providers/providers.module';
import { WebhooksModule } from './webhooks/webhooks.module';

const env = safeEnv();

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: env.RATE_LIMIT_TTL_SECONDS * 1000,
        limit: env.RATE_LIMIT_MAX,
      },
    ]),
    DatabaseModule,
    ProvidersModule,
    ProcessingModule,
    WebhooksModule,
    EventsModule,
    MetricsModule,
    HealthModule,
  ],
})
export class AppModule {}
