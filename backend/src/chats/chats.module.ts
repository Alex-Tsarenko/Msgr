import { Module } from '@nestjs/common';
import { ChatsController } from './chats.controller';
import { ChatsService } from './chats.service';
import { EventsModule } from '../events/events.module';
import { MessagesModule } from '../messages/messages.module';

@Module({
  imports: [EventsModule, MessagesModule],
  controllers: [ChatsController],
  providers: [ChatsService],
})
export class ChatsModule {}
