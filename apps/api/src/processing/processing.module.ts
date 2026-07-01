import { Module } from '@nestjs/common';
import { StatusTransitionService } from '../common/status-transition';
import { OrderProjectorService } from './order-projector.service';
import { ProcessingService } from './processing.service';
import { QueueService } from './queue.service';
import { WorkerService } from './worker.service';

@Module({
  providers: [
    QueueService,
    OrderProjectorService,
    ProcessingService,
    WorkerService,
    StatusTransitionService,
  ],
  exports: [QueueService, ProcessingService, WorkerService],
})
export class ProcessingModule {}
