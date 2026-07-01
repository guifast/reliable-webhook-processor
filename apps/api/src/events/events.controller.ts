import { Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(@Inject(EventsService) private readonly events: EventsService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.events.list(query);
  }

  @Get(':eventId')
  get(@Param('eventId') eventId: string) {
    return this.events.get(eventId);
  }

  @Get(':eventId/attempts')
  attempts(@Param('eventId') eventId: string) {
    return this.events.attempts(eventId);
  }

  @Post(':eventId/replay')
  replay(@Param('eventId') eventId: string, @Body() body: unknown) {
    return this.events.replay(eventId, body);
  }
}
