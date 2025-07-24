import { Test, TestingModule } from '@nestjs/testing';
import { CollabGateway } from './collab.gateway';
import { MessagesService } from '../messages/messages.service';
import { RoomsService } from '../rooms/rooms.service';
import { UsersService } from '../users/users.service';
import { RedisPubSubService } from '../redis/redis-pubsub.service';

const mockMessagesService = { create: jest.fn(), edit: jest.fn(), softDelete: jest.fn() };
const mockRoomsService = { addMember: jest.fn(() => []), removeMember: jest.fn(() => []) };
const mockUsersService = { setOnline: jest.fn() };
const mockRedisPubSub = { subscribe: jest.fn(), publish: jest.fn() };

describe('CollabGateway', () => {
  let gateway: CollabGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollabGateway,
        { provide: MessagesService, useValue: mockMessagesService },
        { provide: RoomsService, useValue: mockRoomsService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: RedisPubSubService, useValue: mockRedisPubSub },
      ],
    }).compile();

    gateway = module.get<CollabGateway>(CollabGateway);
    (gateway as any).server = { to: jest.fn().mockReturnThis(), emit: jest.fn() };
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  it('should add member and emit userJoined on joinRoom', async () => {
    const client: any = { id: 'socket1', join: jest.fn(), to: jest.fn().mockReturnThis(), emit: jest.fn() };
    const result = await gateway.handleJoinRoom(client, { roomId: 'room1', userId: 'user1' });
    expect(mockRoomsService.addMember).toHaveBeenCalledWith('room1', 'user1');
    expect(result.event).toBe('joinedRoom');
  });

  it('should throw WsException on empty message', async () => {
    const client: any = {};
    await expect(
      gateway.handleSendMessage(client, { roomId: 'r1', senderId: 'u1', content: '', timestamp: 0 }),
    ).rejects.toThrow();
  });
});
