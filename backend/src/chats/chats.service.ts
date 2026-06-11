import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ChatsService {
  constructor(private db: DatabaseService) {}

  async create(userId: number, recipientId: number) {
    const existing = await this.db.query(
      `SELECT cp1.chat_id AS id
       FROM chat_participants cp1
       JOIN chat_participants cp2 ON cp1.chat_id = cp2.chat_id
       JOIN chats c ON c.id = cp1.chat_id
       WHERE cp1.user_id = $1 AND cp2.user_id = $2 AND c.type = 'direct'
       LIMIT 1`,
      [userId, recipientId],
    );
    if (existing.rows.length > 0) {
      return { id: existing.rows[0].id, type: 'direct' };
    }

    const chatResult = await this.db.query(
      `INSERT INTO chats (type) VALUES ('direct') RETURNING id`,
    );
    const chatId = chatResult.rows[0].id;

    await this.db.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, userId, recipientId],
    );

    return { id: chatId, type: 'direct' };
  }

  async findAllForUser(userId: number) {
    const result = await this.db.query(
      `SELECT c.id, c.type,
              json_agg(json_build_object('id', u.id, 'username', u.username, 'avatarUrl', u.avatar_url)) AS participants
       FROM chats c
       JOIN chat_participants cp ON cp.chat_id = c.id
       JOIN chat_participants cp2 ON cp2.chat_id = c.id
       JOIN users u ON u.id = cp2.user_id
       WHERE cp.user_id = $1
       GROUP BY c.id, c.type
       ORDER BY c.created_at DESC`,
      [userId],
    );

    const chats = result.rows;

    for (const chat of chats) {
      const lastMsg = await this.db.query(
        `SELECT id, text, sender_id AS "senderId", created_at AS "createdAt"
         FROM messages
         WHERE chat_id = $1
         ORDER BY created_at DESC
         LIMIT 1`,
        [chat.id],
      );
      chat.lastMessage = lastMsg.rows[0] || null;
    }

    return chats;
  }

  async getMessages(chatId: number, userId: number, limit: number, offset: number) {
    const participant = await this.db.query(
      'SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId],
    );
    if (participant.rows.length === 0) {
      throw new NotFoundException('Chat not found');
    }

    const result = await this.db.query(
      `SELECT id, chat_id AS "chatId", sender_id AS "senderId", text, created_at AS "createdAt",
              forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"
       FROM messages
       WHERE chat_id = $1
       ORDER BY created_at ASC
       LIMIT $2 OFFSET $3`,
      [chatId, limit, offset],
    );
    return result.rows;
  }

  async sendMessage(
    chatId: number,
    senderId: number,
    text: string,
    forwardedFromId?: number,
    forwardedFromType?: string,
  ) {
    const result = await this.db.query(
      `INSERT INTO messages (chat_id, sender_id, text, forwarded_from_id, forwarded_from_type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, chat_id AS "chatId", sender_id AS "senderId", text, created_at AS "createdAt",
                 forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"`,
      [chatId, senderId, text, forwardedFromId || null, forwardedFromType || null],
    );
    return result.rows[0];
  }

  async editMessage(chatId: number, userId: number, messageId: number, text: string) {
    const result = await this.db.query(
      `UPDATE messages SET text = $1
       WHERE id = $2 AND chat_id = $3 AND sender_id = $4
       RETURNING id, chat_id AS "chatId", sender_id AS "senderId", text, created_at AS "createdAt",
                 forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"`,
      [text, messageId, chatId, userId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException('Message not found');
    }
    return result.rows[0];
  }

  async deleteMessages(chatId: number, userId: number, ids: number[]) {
    const participant = await this.db.query(
      'SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId],
    );
    if (participant.rows.length === 0) {
      throw new NotFoundException('Chat not found');
    }
    const result = await this.db.query(
      'DELETE FROM messages WHERE chat_id = $1 AND id = ANY($2::int[]) RETURNING id',
      [chatId, ids],
    );
    return result.rows.map((r) => r.id);
  }

  async deleteChat(chatId: number, userId: number) {
    const participant = await this.db.query(
      'SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId],
    );
    if (participant.rows.length === 0) {
      throw new NotFoundException('Chat not found');
    }
    await this.db.query('DELETE FROM chats WHERE id = $1', [chatId]);
    return { ok: true };
  }

  async getParticipantIds(chatId: number): Promise<number[]> {
    const result = await this.db.query(
      'SELECT user_id FROM chat_participants WHERE chat_id = $1',
      [chatId],
    );
    return result.rows.map((r) => r.user_id);
  }
}
