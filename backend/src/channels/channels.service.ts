import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ChannelsService {
  constructor(private db: DatabaseService) {}

  async create(name: string, ownerId: number) {
    try {
      const result = await this.db.query(
        `INSERT INTO channels (name, owner_id)
         VALUES ($1, $2)
         RETURNING id, name, owner_id AS "ownerId", avatar_url AS "avatarUrl"`,
        [name, ownerId],
      );
      const channel = result.rows[0];

      await this.db.query(
        'INSERT INTO channel_members (channel_id, user_id) VALUES ($1, $2)',
        [channel.id, ownerId],
      );

      return channel;
    } catch (e) {
      if (e.code === '23505') {
        throw new ConflictException('Channel name already exists');
      }
      throw e;
    }
  }

  async findAll(userId: number) {
    const result = await this.db.query(
      `SELECT c.id, c.name, c.owner_id AS "ownerId", c.avatar_url AS "avatarUrl",
              CASE WHEN cm.user_id IS NOT NULL THEN true ELSE false END AS joined
       FROM channels c
       LEFT JOIN channel_members cm ON cm.channel_id = c.id AND cm.user_id = $1
       ORDER BY c.name`,
      [userId],
    );
    return result.rows;
  }

  async join(channelId: number, userId: number) {
    const channel = await this.db.query(
      'SELECT id FROM channels WHERE id = $1',
      [channelId],
    );
    if (channel.rows.length === 0) {
      throw new NotFoundException('Channel not found');
    }

    await this.db.query(
      `INSERT INTO channel_members (channel_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [channelId, userId],
    );
    return { ok: true };
  }

  async leave(channelId: number, userId: number) {
    await this.db.query(
      'DELETE FROM channel_members WHERE channel_id = $1 AND user_id = $2',
      [channelId, userId],
    );
    return { ok: true };
  }

  async getMessages(channelId: number, limit: number, offset: number) {
    const result = await this.db.query(
      `SELECT id, channel_id AS "channelId", sender_id AS "senderId", text, created_at AS "createdAt",
              forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"
       FROM channel_messages
       WHERE channel_id = $1
       ORDER BY created_at ASC
       LIMIT $2 OFFSET $3`,
      [channelId, limit, offset],
    );
    return result.rows;
  }

  async sendMessage(
    channelId: number,
    senderId: number,
    text: string,
    forwardedFromId?: number,
    forwardedFromType?: string,
  ) {
    const result = await this.db.query(
      `INSERT INTO channel_messages (channel_id, sender_id, text, forwarded_from_id, forwarded_from_type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, channel_id AS "channelId", sender_id AS "senderId", text, created_at AS "createdAt",
                 forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"`,
      [channelId, senderId, text, forwardedFromId || null, forwardedFromType || null],
    );
    return result.rows[0];
  }

  async editMessage(channelId: number, userId: number, messageId: number, text: string) {
    const result = await this.db.query(
      `UPDATE channel_messages SET text = $1
       WHERE id = $2 AND channel_id = $3 AND sender_id = $4
       RETURNING id, channel_id AS "channelId", sender_id AS "senderId", text, created_at AS "createdAt",
                 forwarded_from_id AS "forwardedFromId", forwarded_from_type AS "forwardedFromType"`,
      [text, messageId, channelId, userId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException('Message not found');
    }
    return result.rows[0];
  }

  async deleteMessages(channelId: number, userId: number, ids: number[]) {
    const member = await this.db.query(
      'SELECT 1 FROM channel_members WHERE channel_id = $1 AND user_id = $2',
      [channelId, userId],
    );
    if (member.rows.length === 0) {
      throw new NotFoundException('Channel not found');
    }
    const result = await this.db.query(
      'DELETE FROM channel_messages WHERE channel_id = $1 AND id = ANY($2::int[]) RETURNING id',
      [channelId, ids],
    );
    return result.rows.map((r) => r.id);
  }

  async updateAvatar(channelId: number, avatarUrl: string) {
    const result = await this.db.query(
      'UPDATE channels SET avatar_url = $1 WHERE id = $2 RETURNING id, name, owner_id AS "ownerId", avatar_url AS "avatarUrl"',
      [avatarUrl, channelId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException('Channel not found');
    }
    return result.rows[0];
  }

  async getMemberIds(channelId: number): Promise<number[]> {
    const result = await this.db.query(
      'SELECT user_id FROM channel_members WHERE channel_id = $1',
      [channelId],
    );
    return result.rows.map((r) => r.user_id);
  }
}
