import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Req, UseGuards, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { ChannelsService } from './channels.service';
import { EventsService } from '../events/events.service';
import { MessagesService } from '../messages/messages.service';
import { UploadsService } from '../uploads/uploads.service';

@Controller('api/channels')
@UseGuards(AuthGuard)
export class ChannelsController {
  constructor(
    private channelsService: ChannelsService,
    private eventsService: EventsService,
    private messagesService: MessagesService,
    private uploadsService: UploadsService,
  ) {}

  @Get()
  findAll(@Req() req: FastifyRequest) {
    const user = (req as any).user;
    return this.channelsService.findAll(user.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: FastifyRequest, @Body() body: { name: string }) {
    const user = (req as any).user;
    return this.channelsService.create(body.name, user.id);
  }

  @Post(':id/join')
  @HttpCode(HttpStatus.OK)
  join(@Req() req: FastifyRequest, @Param('id') id: string) {
    const user = (req as any).user;
    return this.channelsService.join(parseInt(id, 10), user.id);
  }

  @Post(':id/leave')
  @HttpCode(HttpStatus.OK)
  leave(@Req() req: FastifyRequest, @Param('id') id: string) {
    const user = (req as any).user;
    return this.channelsService.leave(parseInt(id, 10), user.id);
  }

  @Get(':channelId/messages')
  getMessages(
    @Param('channelId') channelId: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    return this.channelsService.getMessages(
      parseInt(channelId, 10),
      parseInt(limit, 10) || 50,
      parseInt(offset, 10) || 0,
    );
  }

  @Post(':channelId/messages')
  @HttpCode(HttpStatus.CREATED)
  async sendMessage(
    @Req() req: FastifyRequest,
    @Param('channelId') channelId: string,
    @Body() body: { text: string },
  ) {
    const user = (req as any).user;
    const id = parseInt(channelId, 10);
    const message = await this.channelsService.sendMessage(id, user.id, body.text);

    const memberIds = await this.channelsService.getMemberIds(id);
    const recipients = memberIds.filter((mid) => mid !== user.id);
    this.eventsService.sendToUsers(recipients, 'new_message', message);

    return message;
  }

  @Patch(':channelId/messages/:messageId')
  @HttpCode(HttpStatus.OK)
  async editMessage(
    @Req() req: FastifyRequest,
    @Param('channelId') channelId: string,
    @Param('messageId') messageId: string,
    @Body() body: { text: string },
  ) {
    const user = (req as any).user;
    const id = parseInt(channelId, 10);
    const message = await this.channelsService.editMessage(
      id,
      user.id,
      parseInt(messageId, 10),
      body.text,
    );

    const memberIds = await this.channelsService.getMemberIds(id);
    const recipients = memberIds.filter((mid) => mid !== user.id);
    this.eventsService.sendToUsers(recipients, 'message_edited', message);

    return message;
  }

  @Delete(':channelId/messages')
  @HttpCode(HttpStatus.OK)
  async deleteMessages(
    @Req() req: FastifyRequest,
    @Param('channelId') channelId: string,
    @Body() body: { ids: number[] },
  ) {
    const user = (req as any).user;
    const id = parseInt(channelId, 10);
    const deletedIds = await this.channelsService.deleteMessages(id, user.id, body.ids || []);

    const memberIds = await this.channelsService.getMemberIds(id);
    const recipients = memberIds.filter((mid) => mid !== user.id);
    this.eventsService.sendToUsers(recipients, 'messages_deleted', { channelId: id, ids: deletedIds });

    return { ids: deletedIds };
  }

  @Post(':id/avatar')
  @HttpCode(HttpStatus.OK)
  async uploadAvatar(@Req() req: FastifyRequest, @Param('id') id: string) {
    const file = await (req as any).file();
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const buffer = await file.toBuffer();
    const avatarUrl = await this.uploadsService.saveAvatar(buffer, file.filename, 'channels');
    const updated = await this.channelsService.updateAvatar(parseInt(id, 10), avatarUrl);

    return updated;
  }

  @Post(':channelId/messages/forward')
  @HttpCode(HttpStatus.CREATED)
  async forwardMessage(
    @Req() req: FastifyRequest,
    @Param('channelId') channelId: string,
    @Body() body: { fromId: number; fromType: 'chat' | 'channel' },
  ) {
    const user = (req as any).user;
    const id = parseInt(channelId, 10);

    const original = await this.messagesService.findById(body.fromId, body.fromType);

    const message = await this.channelsService.sendMessage(
      id,
      user.id,
      original.text,
      body.fromId,
      body.fromType,
    );

    const memberIds = await this.channelsService.getMemberIds(id);
    const recipients = memberIds.filter((mid) => mid !== user.id);
    this.eventsService.sendToUsers(recipients, 'new_message', message);

    return message;
  }
}
