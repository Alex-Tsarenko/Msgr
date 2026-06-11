import { Controller, Get, Post, Patch, Delete, Body, Param, Query, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { ChatsService } from './chats.service';
import { EventsService } from '../events/events.service';
import { MessagesService } from '../messages/messages.service';

@Controller('api/chats')
@UseGuards(AuthGuard)
export class ChatsController {
  constructor(
    private chatsService: ChatsService,
    private eventsService: EventsService,
    private messagesService: MessagesService,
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

  @Delete(':chatId')
  @HttpCode(HttpStatus.OK)
  async deleteChat(@Req() req: FastifyRequest, @Param('chatId') chatId: string) {
    const user = (req as any).user;
    return this.chatsService.deleteChat(parseInt(chatId, 10), user.id);
  }

  @Delete(':chatId/messages')
  @HttpCode(HttpStatus.OK)
  async deleteMessages(
    @Req() req: FastifyRequest,
    @Param('chatId') chatId: string,
    @Body() body: { ids: number[] },
  ) {
    const user = (req as any).user;
    const id = parseInt(chatId, 10);
    const deletedIds = await this.chatsService.deleteMessages(id, user.id, body.ids || []);

    const participantIds = await this.chatsService.getParticipantIds(id);
    const recipients = participantIds.filter((pid) => pid !== user.id);
    this.eventsService.sendToUsers(recipients, 'messages_deleted', { chatId: id, ids: deletedIds });

    return { ids: deletedIds };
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
    const recipients = participantIds.filter((pid) => pid !== user.id);
    this.eventsService.sendToUsers(recipients, 'new_message', message);

    return message;
  }

  @Patch(':chatId/messages/:messageId')
  @HttpCode(HttpStatus.OK)
  async editMessage(
    @Req() req: FastifyRequest,
    @Param('chatId') chatId: string,
    @Param('messageId') messageId: string,
    @Body() body: { text: string },
  ) {
    const user = (req as any).user;
    const id = parseInt(chatId, 10);
    const message = await this.chatsService.editMessage(
      id,
      user.id,
      parseInt(messageId, 10),
      body.text,
    );

    const participantIds = await this.chatsService.getParticipantIds(id);
    const recipients = participantIds.filter((pid) => pid !== user.id);
    this.eventsService.sendToUsers(recipients, 'message_edited', message);

    return message;
  }

  @Post(':chatId/messages/forward')
  @HttpCode(HttpStatus.CREATED)
  async forwardMessage(
    @Req() req: FastifyRequest,
    @Param('chatId') chatId: string,
    @Body() body: { fromId: number; fromType: 'chat' | 'channel' },
  ) {
    const user = (req as any).user;
    const id = parseInt(chatId, 10);

    const original = await this.messagesService.findById(body.fromId, body.fromType);

    const message = await this.chatsService.sendMessage(
      id,
      user.id,
      original.text,
      body.fromId,
      body.fromType,
    );

    const participantIds = await this.chatsService.getParticipantIds(id);
    const recipients = participantIds.filter((pid) => pid !== user.id);
    this.eventsService.sendToUsers(recipients, 'new_message', message);

    return message;
  }
}
