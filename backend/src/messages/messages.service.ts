import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class MessagesService {
  constructor(private db: DatabaseService) {}

  async findById(id: number, type: 'chat' | 'channel') {
    if (type === 'channel') {
      const result = await this.db.query(
        `SELECT cm.id, cm.channel_id AS "channelId", cm.sender_id AS "senderId",
                cm.text, cm.created_at AS "createdAt",
                u.username AS "senderUsername",
                c.name AS "channelName"
         FROM channel_messages cm
         JOIN users u ON u.id = cm.sender_id
         JOIN channels c ON c.id = cm.channel_id
         WHERE cm.id = $1`,
        [id],
      );
      if (result.rows.length === 0) {
        throw new NotFoundException('Message not found');
      }
      return { ...result.rows[0], type: 'channel' };
    }

    const result = await this.db.query(
      `SELECT m.id, m.chat_id AS "chatId", m.sender_id AS "senderId",
              m.text, m.created_at AS "createdAt",
              u.username AS "senderUsername"
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = $1`,
      [id],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException('Message not found');
    }
    return { ...result.rows[0], type: 'chat' };
  }
}
