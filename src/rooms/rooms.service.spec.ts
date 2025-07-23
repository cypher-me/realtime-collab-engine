import { Test, TestingModule } from '@nestjs/testing';
import { RoomsService } from './rooms.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Room } from './room.entity';

const mockRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
};

describe('RoomsService', () => {
  let service: RoomsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomsService,
        { provide: getRepositoryToken(Room), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<RoomsService>(RoomsService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  it('should add and return room members', () => {
    const members = service.addMember('room1', 'user1');
    expect(members).toContain('user1');
  });

  it('should remove a member from a room', () => {
    service.addMember('room2', 'userA');
    service.addMember('room2', 'userB');
    const members = service.removeMember('room2', 'userA');
    expect(members).not.toContain('userA');
    expect(members).toContain('userB');
  });
});
