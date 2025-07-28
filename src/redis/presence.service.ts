import { Injectable, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.module';

const PRESENCE_TTL_SECONDS = 30;
const PRESENCE_KEY = (roomId: string) => `presence:${roomId}`;

/**
 * Redis-backed presence tracker using sorted sets.
 * Score = Unix timestamp of last heartbeat.
 * Expired members (score older than TTL) are pruned on read.
 */
@Injectable()
export class PresenceService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async heartbeat(roomId: string, userId: string): Promise<void> {
    const key = PRESENCE_KEY(roomId);
    const now = Math.floor(Date.now() / 1000);
    await this.redis.zadd(key, now, userId);
    await this.redis.expire(key, PRESENCE_TTL_SECONDS * 2);
  }

  async getActiveUsers(roomId: string): Promise<string[]> {
    const key = PRESENCE_KEY(roomId);
    const cutoff = Math.floor(Date.now() / 1000) - PRESENCE_TTL_SECONDS;
    // Prune stale entries
    await this.redis.zremrangebyscore(key, '-inf', cutoff);
    return this.redis.zrange(key, 0, -1);
  }

  async removeUser(roomId: string, userId: string): Promise<void> {
    await this.redis.zrem(PRESENCE_KEY(roomId), userId);
  }

  async getActiveRoomCount(): Promise<number> {
    const keys = await this.redis.keys('presence:*');
    return keys.length;
  }
}
