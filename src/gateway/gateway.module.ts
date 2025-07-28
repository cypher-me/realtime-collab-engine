import { Module } from '@nestjs/common';
import { CollabGateway } from './collab.gateway';
import { MessagesModule } from '../messages/messages.module';
import { RoomsModule } from '../rooms/rooms.module';
import { UsersModule } from '../users/users.module';
import { RedisPubSubService } from '../redis/redis-pubsub.service';
import { PresenceService } from '../redis/presence.service';
import { AuthModule } from '../auth/auth.module';
import { MetricsService } from '../metrics/metrics.service';

@Module({
  imports: [MessagesModule, RoomsModule, UsersModule, AuthModule],
  providers: [CollabGateway, RedisPubSubService, PresenceService, MetricsService],
  exports: [CollabGateway, MetricsService],
})
export class GatewayModule {}
