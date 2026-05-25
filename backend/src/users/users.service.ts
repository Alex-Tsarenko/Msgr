import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  async findAll() {
    const result = await this.db.query(
      'SELECT id, username FROM users ORDER BY username',
    );
    return result.rows;
  }

  async findById(id: number) {
    const result = await this.db.query(
      'SELECT id, username FROM users WHERE id = $1',
      [id],
    );
    return result.rows[0] || null;
  }
}
