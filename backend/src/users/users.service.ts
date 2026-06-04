import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  async findAll() {
    const result = await this.db.query(
      'SELECT id, username, avatar_url AS "avatarUrl" FROM users ORDER BY username',
    );
    return result.rows;
  }

  async findById(id: number) {
    const result = await this.db.query(
      'SELECT id, username, avatar_url AS "avatarUrl" FROM users WHERE id = $1',
      [id],
    );
    return result.rows[0] || null;
  }

  async updateAvatar(userId: number, avatarUrl: string) {
    const result = await this.db.query(
      'UPDATE users SET avatar_url = $1 WHERE id = $2 RETURNING id, username, avatar_url AS "avatarUrl"',
      [avatarUrl, userId],
    );
    return result.rows[0];
  }
}
