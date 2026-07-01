import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { safeEnv } from '@rwp/config';
import PgBoss from 'pg-boss';

export const webhookQueueName = 'webhook-event-processing';

export type WebhookJob = {
  eventId: string;
  replayRequestId?: string;
};

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly env = safeEnv();
  private boss: PgBoss | null = null;

  async onModuleInit(): Promise<void> {
    await this.start();
  }

  async onModuleDestroy(): Promise<void> {
    await this.stop();
  }

  async start(): Promise<void> {
    if (this.boss) {
      return;
    }

    this.boss = new PgBoss({
      connectionString: this.env.DATABASE_URL,
      application_name: 'reliable-webhook-processor',
    });
    this.boss.on('error', (error) => {
      this.logger.error({ message: 'pg_boss_error', error: error.message });
    });
    await this.boss.start();
    await this.boss.createQueue(webhookQueueName, {
      name: webhookQueueName,
      retryLimit: 0,
      expireInSeconds: Math.ceil(this.env.WORKER_JOB_TIMEOUT_MS / 1000),
    });
  }

  async stop(): Promise<void> {
    if (!this.boss) {
      return;
    }

    await this.boss.stop();
    this.boss = null;
  }

  async enqueue(job: WebhookJob, delaySeconds = 0): Promise<void> {
    const boss = this.requireBoss();
    const startAfter = delaySeconds > 0 ? new Date(Date.now() + delaySeconds * 1000) : undefined;
    await boss.send(webhookQueueName, job, {
      retryLimit: 0,
      expireInSeconds: Math.ceil(this.env.WORKER_JOB_TIMEOUT_MS / 1000),
      ...(startAfter ? { startAfter } : {}),
    });
  }

  async work(handler: (job: WebhookJob) => Promise<void>): Promise<void> {
    const boss = this.requireBoss();
    await boss.work<WebhookJob>(
      webhookQueueName,
      { batchSize: this.env.WORKER_CONCURRENCY },
      async (jobs) => {
        await Promise.all(jobs.map((job) => handler(job.data)));
      },
    );
  }

  isReady(): boolean {
    return this.boss !== null;
  }

  private requireBoss(): PgBoss {
    if (!this.boss) {
      throw new Error('Queue is not started.');
    }

    return this.boss;
  }
}
