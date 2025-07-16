import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('online')
  async getOnlineUsers() {
    const users = await this.usersService.findOnlineUsers();
    return users.map(u => ({ id: u.id, username: u.username }));
  }
}
