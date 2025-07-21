import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MetricsService } from './metrics.service';
import { CollabGateway } from '../gateway/collab.gateway';

@Controller()
@UseGuards(AuthGuard('jwt'))
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly gateway: CollabGateway,
  ) {}

  @Get('metrics')
  getMetrics() {
    return this.metricsService.getMetrics();
  }

  @Post('broadcast')
  broadcast(@Body() body: { content: string; senderId: string }) {
    this.gateway.server.emit('systemBroadcast', {
      content: body.content,
      senderId: body.senderId ?? 'system',
      timestamp: new Date().toISOString(),
    });
    return { success: true, message: 'Broadcast sent to all clients' };
  }
}
