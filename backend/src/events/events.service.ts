import { Injectable } from '@nestjs/common';
import { FastifyReply } from 'fastify';

interface Client {
  userId: number;
  reply: FastifyReply;
}

@Injectable()
export class EventsService {
  private clients: Client[] = [];

  addClient(userId: number, reply: FastifyReply) {
    this.clients.push({ userId, reply });
  }

  removeClient(reply: FastifyReply) {
    this.clients = this.clients.filter((c) => c.reply !== reply);
  }

  sendToUser(userId: number, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients) {
      if (client.userId === userId) {
        client.reply.raw.write(payload);
      }
    }
  }

  sendToUsers(userIds: number[], event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients) {
      if (userIds.includes(client.userId)) {
        client.reply.raw.write(payload);
      }
    }
  }

  broadcast(event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients) {
      client.reply.raw.write(payload);
    }
  }
}
