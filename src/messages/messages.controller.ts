import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MessagesService } from './messages.service';

@Controller('rooms/:roomId/messages')
@UseGuards(AuthGuard('jwt'))
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  getHistory(
    @Param('roomId') roomId: string,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.findByRoom(roomId, limit ? parseInt(limit) : 50);
  }

  @Post()
  createViaHttp(
    @Param('roomId') roomId: string,
    @Body() body: { senderId: string; content: string },
  ) {
    return this.messagesService.create(roomId, body.senderId, body.content, Date.now());
  }
}
