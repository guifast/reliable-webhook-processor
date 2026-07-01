import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get('summary')
  async summary() {
    const [totalReceived, statusGroups, providerGroups, eventTypeGroups, attempts] =
      await this.prisma.$transaction([
        this.prisma.webhookEvent.count(),
        this.prisma.webhookEvent.groupBy({
          by: ['status'],
          _count: true,
          orderBy: { status: 'asc' },
        }),
        this.prisma.webhookEvent.groupBy({
          by: ['provider'],
          _count: true,
          orderBy: { provider: 'asc' },
        }),
        this.prisma.webhookEvent.groupBy({
          by: ['eventType'],
          _count: true,
          orderBy: { eventType: 'asc' },
        }),
        this.prisma.processingAttempt.aggregate({ _avg: { durationMs: true } }),
      ]);

    return {
      totalReceived,
      averageProcessingDurationMs: attempts._avg.durationMs ?? 0,
      byStatus: Object.fromEntries(statusGroups.map((item) => [item.status, item._count])),
      byProvider: Object.fromEntries(providerGroups.map((item) => [item.provider, item._count])),
      byEventType: Object.fromEntries(eventTypeGroups.map((item) => [item.eventType, item._count])),
    };
  }
}
