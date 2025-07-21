import { Injectable } from '@nestjs/common';
import { RoomsService } from '../rooms/rooms.service';
import { MessagesService } from '../messages/messages.service';

export interface GatewayMetrics {
  activeConnections: number;
  activeRooms: number;
  totalRoomMembers: number;
  uptime: number;
  timestamp: string;
}

@Injectable()
export class MetricsService {
  private activeConnections = 0;
  private readonly startTime = Date.now();

  constructor(
    private readonly roomsService: RoomsService,
    private readonly messagesService: MessagesService,
  ) {}

  incrementConnections() { this.activeConnections++; }
  decrementConnections() { this.activeConnections = Math.max(0, this.activeConnections - 1); }

  getMetrics(): GatewayMetrics {
    const activeRooms = this.roomsService.getActiveRooms();
    return {
      activeConnections: this.activeConnections,
      activeRooms: activeRooms.length,
      totalRoomMembers: activeRooms.reduce((sum, r) => sum + r.members.length, 0),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}
