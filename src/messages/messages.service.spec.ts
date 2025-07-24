import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Message } from './message.entity';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

const mockMessage = {
  id: 'msg-1',
  roomId: 'room-1',
  senderId: 'user-1',
  content: 'Hello world',
  timestamp: 1720000000000,
  isDeleted: false,
  editedAt: null,
};

const mockRepo = {
  create: jest.fn((dto) => ({ ...mockMessage, ...dto })),
  save: jest.fn(async (msg) => msg),
  find: jest.fn(async () => [mockMessage]),
  findOne: jest.fn(async () => ({ ...mockMessage })),
  count: jest.fn(async () => 1),
};

describe('MessagesService', () => {
  let service: MessagesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: getRepositoryToken(Message), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<MessagesService>(MessagesService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  it('should create and return a message', async () => {
    const msg = await service.create('room-1', 'user-1', 'Hello', Date.now());
    expect(msg.content).toBe('Hello');
    expect(mockRepo.save).toHaveBeenCalled();
  });

  it('should throw ForbiddenException when non-sender edits message', async () => {
    await expect(service.edit('msg-1', 'new content', 'other-user')).rejects.toThrow(ForbiddenException);
  });

  it('should throw ForbiddenException when non-sender deletes message', async () => {
    await expect(service.softDelete('msg-1', 'other-user')).rejects.toThrow(ForbiddenException);
  });

  it('should throw NotFoundException when message does not exist', async () => {
    mockRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.edit('bad-id', 'content', 'user-1')).rejects.toThrow(NotFoundException);
  });
});
