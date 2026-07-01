import { Inject, Injectable, Logger } from '@nestjs/common';
import { ProcessingService } from './processing.service';
import { QueueService, WebhookJob } from './queue.service';

@Injectable()
export class WorkerService {
  private readonly logger = new Logger(WorkerService.name);
  private started = false;

  constructor(
    @Inject(QueueService)
    private readonly queue: QueueService,
    @Inject(ProcessingService)
    private readonly processing: ProcessingService,
  ) {}

  async start(): Promise<void> {
    if (this.started) {
      return;
    }
    await this.queue.work(async (job: WebhookJob) => {
      await this.processing.process(job.eventId, job.replayRequestId);
    });
    this.started = true;
    this.logger.log('Webhook worker started.');
  }

  async stop(): Promise<void> {
    await this.queue.stop();
    this.started = false;
  }
}
