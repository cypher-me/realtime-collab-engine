import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async create(roomId: string, senderId: string, content: string, timestamp: number): Promise<Message> {
    const message = this.messageRepo.create({ roomId, senderId, content, timestamp });
    return this.messageRepo.save(message);
  }

  async findByRoom(roomId: string, limit = 50): Promise<Message[]> {
    return this.messageRepo.find({
      where: { roomId, isDeleted: false },
      order: { timestamp: 'ASC' },
      take: limit,
    });
  }

  async edit(messageId: string, content: string, editorId: string): Promise<Message> {
    const message = await this.messageRepo.findOne({ where: { id: messageId } });
    if (!message) throw new NotFoundException(`Message ${messageId} not found`);
    if (message.senderId !== editorId) throw new ForbiddenException('Cannot edit another user\'s message');
    message.content = content;
    message.editedAt = new Date();
    return this.messageRepo.save(message);
  }

  async softDelete(messageId: string, deleterId: string): Promise<void> {
    const message = await this.messageRepo.findOne({ where: { id: messageId } });
    if (!message) throw new NotFoundException(`Message ${messageId} not found`);
    if (message.senderId !== deleterId) throw new ForbiddenException('Cannot delete another user\'s message');
    message.isDeleted = true;
    await this.messageRepo.save(message);
  }

  async countByRoom(roomId: string): Promise<number> {
    return this.messageRepo.count({ where: { roomId, isDeleted: false } });
  }
}
