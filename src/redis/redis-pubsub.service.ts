import { Injectable, Inject, OnModuleInit, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT, REDIS_SUBSCRIBER } from './redis.module';

export const ROOM_UPDATES_CHANNEL = 'roomUpdates';
export const PRESENCE_CHANNEL = 'presenceUpdates';

@Injectable()
export class RedisPubSubService implements OnModuleInit {
  private readonly logger = new Logger(RedisPubSubService.name);
  private handlers = new Map<string, ((message: string) => void)[]>();

  constructor(
    @Inject(REDIS_CLIENT) private readonly publisher: Redis,
    @Inject(REDIS_SUBSCRIBER) private readonly subscriber: Redis,
  ) {}

  async onModuleInit() {
    this.subscriber.on('message', (channel: string, message: string) => {
      const fns = this.handlers.get(channel) ?? [];
      fns.forEach(fn => fn(message));
    });
    await this.subscriber.subscribe(ROOM_UPDATES_CHANNEL, PRESENCE_CHANNEL);
    this.logger.log('Redis Pub/Sub subscribed to channels');
  }

  async publish(channel: string, payload: object): Promise<void> {
    await this.publisher.publish(channel, JSON.stringify(payload));
  }

  subscribe(channel: string, handler: (message: string) => void): void {
    const existing = this.handlers.get(channel) ?? [];
    this.handlers.set(channel, [...existing, handler]);
  }
}
