import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

/**
 * Simple in-process token window rate limiter for WebSocket events.
 * Limits each socket to maxRequests per windowMs.
 */
@Injectable()
export class WsRateLimitGuard implements CanActivate {
  private readonly maxRequests = 30;
  private readonly windowMs = 10_000; // 10 seconds
  private readonly store = new Map<string, RateLimitEntry>();

  canActivate(context: ExecutionContext): boolean {
    const client: Socket = context.switchToWs().getClient();
    const socketId = client.id;
    const now = Date.now();

    const entry = this.store.get(socketId);

    if (!entry || now - entry.windowStart > this.windowMs) {
      this.store.set(socketId, { count: 1, windowStart: now });
      return true;
    }

    if (entry.count >= this.maxRequests) {
      throw new WsException(
        `Rate limit exceeded: max ${this.maxRequests} events per ${this.windowMs / 1000}s`,
      );
    }

    entry.count++;
    return true;
  }

  clearSocket(socketId: string): void {
    this.store.delete(socketId);
  }
}
