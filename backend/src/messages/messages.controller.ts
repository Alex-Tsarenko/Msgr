import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MessagesService } from './messages.service';

@Controller('api/messages')
@UseGuards(AuthGuard)
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Get(':id')
  findById(
    @Param('id') id: string,
    @Query('type') type: string,
  ) {
    const msgType = type === 'channel' ? 'channel' : 'chat';
    return this.messagesService.findById(parseInt(id, 10), msgType);
  }
}
