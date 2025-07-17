import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './room.entity';

@Injectable()
export class RoomsService {
  private readonly activeMembers = new Map<string, Set<string>>();

  constructor(
    @InjectRepository(Room)
    private readonly roomRepo: Repository<Room>,
  ) {}

  async create(roomName: string, ownerId: string): Promise<Room> {
    const existing = await this.roomRepo.findOne({ where: { roomName } });
    if (existing) throw new ConflictException(`Room "${roomName}" already exists`);
    const room = this.roomRepo.create({ roomName, ownerId });
    return this.roomRepo.save(room);
  }

  async findAll(): Promise<Room[]> {
    return this.roomRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findById(id: string): Promise<Room> {
    const room = await this.roomRepo.findOne({ where: { id } });
    if (!room) throw new NotFoundException(`Room ${id} not found`);
    return room;
  }

  addMember(roomId: string, userId: string): string[] {
    if (!this.activeMembers.has(roomId)) {
      this.activeMembers.set(roomId, new Set());
    }
    this.activeMembers.get(roomId)!.add(userId);
    return this.getMembers(roomId);
  }

  removeMember(roomId: string, userId: string): string[] {
    this.activeMembers.get(roomId)?.delete(userId);
    return this.getMembers(roomId);
  }

  getMembers(roomId: string): string[] {
    return Array.from(this.activeMembers.get(roomId) ?? []);
  }

  getActiveRooms(): { roomId: string; members: string[] }[] {
    return Array.from(this.activeMembers.entries())
      .filter(([, members]) => members.size > 0)
      .map(([roomId, members]) => ({ roomId, members: Array.from(members) }));
  }
}
