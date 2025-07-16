import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(username: string, email: string, password: string): Promise<User> {
    const existing = await this.userRepo.findOne({ where: [{ username }, { email }] });
    if (existing) throw new ConflictException('Username or email already taken');
    const passwordHash = await bcrypt.hash(password, 12);
    const user = this.userRepo.create({ username, email, passwordHash });
    return this.userRepo.save(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async setOnline(userId: string, isOnline: boolean): Promise<void> {
    await this.userRepo.update(userId, { isOnline });
  }

  async findOnlineUsers(): Promise<User[]> {
    return this.userRepo.find({ where: { isOnline: true } });
  }
}
