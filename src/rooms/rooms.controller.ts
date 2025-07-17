import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RoomsService } from './rooms.service';

class CreateRoomDto {
  roomName: string;
  ownerId: string;
}

@Controller('rooms')
@UseGuards(AuthGuard('jwt'))
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  findAll() {
    return this.roomsService.findAll();
  }

  @Post()
  create(@Body() dto: CreateRoomDto) {
    return this.roomsService.create(dto.roomName, dto.ownerId);
  }
}
