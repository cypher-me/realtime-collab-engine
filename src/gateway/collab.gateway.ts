import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
  WsException,
} from '@nestjs/websockets';
import { UseFilters, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { MessagesService } from '../messages/messages.service';
import { RoomsService } from '../rooms/rooms.service';
import { UsersService } from '../users/users.service';
import { RedisPubSubService, ROOM_UPDATES_CHANNEL, PRESENCE_CHANNEL } from '../redis/redis-pubsub.service';
import { PresenceService } from '../redis/presence.service';
import { WsExceptionFilter } from '../common/filters/ws-exception.filter';
import { WsRateLimitGuard } from '../common/guards/ws-rate-limit.guard';
import { MetricsService } from '../metrics/metrics.service';
import {
  JoinRoomPayload,
  LeaveRoomPayload,
  SendMessagePayload,
  EditMessagePayload,
  DeleteMessagePayload,
  TypingPayload,
} from '../common/interfaces';

@WebSocketGateway({ namespace: '/collab', cors: { origin: '*' } })
@UseFilters(WsExceptionFilter)
export class CollabGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CollabGateway.name);
  private readonly socketUserMap = new Map<string, string>();

  constructor(
    private readonly messagesService: MessagesService,
    private readonly roomsService: RoomsService,
    private readonly usersService: UsersService,
    private readonly redisPubSub: RedisPubSubService,
    private readonly metricsService: MetricsService,
    private readonly presenceService: PresenceService,
    private readonly rateLimitGuard: WsRateLimitGuard,
  ) {
    this.redisPubSub.subscribe(ROOM_UPDATES_CHANNEL, (raw) => {
      const event = JSON.parse(raw);
      this.server.to(event.roomId).emit(event.type, event.payload);
    });

    this.redisPubSub.subscribe(PRESENCE_CHANNEL, (raw) => {
      const event = JSON.parse(raw);
      this.server.to(event.roomId).emit('presenceUpdate', event.payload);
    });
  }

  async handleConnection(client: Socket) {
    this.metricsService.incrementConnections();
    this.logger.log(`Client connected: ${client.id}`);
  }

  async handleDisconnect(client: Socket) {
    this.metricsService.decrementConnections();
    const userId = this.socketUserMap.get(client.id);
    if (userId) {
      await this.usersService.setOnline(userId, false);
      this.socketUserMap.delete(client.id);
    }
    this.rateLimitGuard.clearSocket(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinRoomPayload,
  ) {
    const { roomId, userId } = payload;
    await client.join(roomId);
    this.socketUserMap.set(client.id, userId);
    await this.usersService.setOnline(userId, true);

    const members = this.roomsService.addMember(roomId, userId);
    await this.presenceService.heartbeat(roomId, userId);
    const redisMembers = await this.presenceService.getActiveUsers(roomId);
    await this.redisPubSub.publish(PRESENCE_CHANNEL, { roomId, payload: { onlineUsers: redisMembers } });

    client.to(roomId).emit('userJoined', { userId, roomId });
    this.logger.log(`User ${userId} joined room ${roomId}`);
    return { event: 'joinedRoom', data: { roomId, members } };
  }

  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: LeaveRoomPayload,
  ) {
    const { roomId, userId } = payload;
    await client.leave(roomId);
    const members = this.roomsService.removeMember(roomId, userId);
    await this.presenceService.removeUser(roomId, userId);
    await this.redisPubSub.publish(PRESENCE_CHANNEL, { roomId, payload: { onlineUsers: members } });

    client.to(roomId).emit('userLeft', { userId, roomId });
    return { event: 'leftRoom', data: { roomId } };
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SendMessagePayload,
  ) {
    const { roomId, senderId, content, timestamp } = payload;
    if (!content?.trim()) throw new WsException('Message content cannot be empty');

    const message = await this.messagesService.create(roomId, senderId, content, timestamp);
    await this.redisPubSub.publish(ROOM_UPDATES_CHANNEL, {
      roomId,
      type: 'newMessage',
      payload: message,
    });

    return { event: 'messageSent', data: message };
  }

  @SubscribeMessage('editMessage')
  async handleEditMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: EditMessagePayload,
  ) {
    const updated = await this.messagesService.edit(
      payload.messageId,
      payload.content,
      payload.editorId,
    );
    this.server.to(updated.roomId).emit('messageEdited', updated);
    return { event: 'messageEdited', data: updated };
  }

  @SubscribeMessage('deleteMessage')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: DeleteMessagePayload,
  ) {
    await this.messagesService.softDelete(payload.messageId, payload.deleterId);
    this.server.emit('messageDeleted', { messageId: payload.messageId });
    return { event: 'messageDeleted', data: { messageId: payload.messageId } };
  }

  @SubscribeMessage('userTyping')
  handleUserTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: TypingPayload,
  ) {
    if (!payload?.roomId || !payload?.userId) return;
    client.to(payload.roomId).emit('userTyping', {
      userId: payload.userId,
      roomId: payload.roomId,
    });
  }

  @SubscribeMessage('getRoomList')
  handleGetRoomList(@ConnectedSocket() client: Socket) {
    const rooms = this.roomsService.getActiveRooms();
    client.emit('roomList', { rooms });
    return { event: 'roomList', data: { rooms } };
  }
}
