import { Module } from '@nestjs/common';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { EventsModule } from '../events/events.module';
import { MessagesModule } from '../messages/messages.module';

@Module({
  imports: [EventsModule, MessagesModule],
  controllers: [ChannelsController],
  providers: [ChannelsService],
})
export class ChannelsModule {}
