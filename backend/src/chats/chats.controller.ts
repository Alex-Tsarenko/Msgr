import { Controller, Get, Post, Body, Param, Query, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { ChatsService } from './chats.service';
import { EventsService } from '../events/events.service';

@Controller('api/chats')
@UseGuards(AuthGuard)
export class ChatsController {
  constructor(
    private chatsService: ChatsService,
    private eventsService: EventsService,
  ) {}

  @Get()
  findAll(@Req() req: FastifyRequest) {
    const user = (req as any).user;
    return this.chatsService.findAllForUser(user.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: FastifyRequest, @Body() body: { recipientId: number }) {
    const user = (req as any).user;
    return this.chatsService.create(user.id, body.recipientId);
  }

  @Get(':chatId/messages')
  getMessages(
    @Req() req: FastifyRequest,
    @Param('chatId') chatId: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    const user = (req as any).user;
    return this.chatsService.getMessages(
      parseInt(chatId, 10),
      user.id,
      parseInt(limit, 10) || 50,
      parseInt(offset, 10) || 0,
    );
  }

  @Post(':chatId/messages')
  @HttpCode(HttpStatus.CREATED)
  async sendMessage(
    @Req() req: FastifyRequest,
    @Param('chatId') chatId: string,
    @Body() body: { text: string },
  ) {
    const user = (req as any).user;
    const id = parseInt(chatId, 10);
    const message = await this.chatsService.sendMessage(id, user.id, body.text);

    const participantIds = await this.chatsService.getParticipantIds(id);
    this.eventsService.sendToUsers(participantIds, 'new_message', message);

    return message;
  }
}
