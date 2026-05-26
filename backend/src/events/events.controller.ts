import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { EventsService } from './events.service';

@Controller('api/events')
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Get()
  @UseGuards(AuthGuard)
  sse(@Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    const user = (req as any).user;

    reply.hijack();

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    reply.raw.write(':\n\n');

    this.eventsService.addClient(user.id, reply);

    req.raw.on('close', () => {
      this.eventsService.removeClient(reply);
    });
  }
}
