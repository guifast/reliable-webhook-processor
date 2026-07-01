import { Module } from '@nestjs/common';
import { ProcessingModule } from '../processing/processing.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [ProcessingModule],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
