import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../database/database.service';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService) {}

  async register(username: string, password: string) {
    const existing = await this.db.query(
      'SELECT id FROM users WHERE username = $1',
      [username],
    );
    if (existing.rows.length > 0) {
      throw new ConflictException('Username already exists');
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await this.db.query(
      'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username',
      [username, hash],
    );
    return result.rows[0];
  }

  async login(username: string, password: string) {
    const result = await this.db.query(
      'SELECT id, username, password FROM users WHERE username = $1',
      [username],
    );
    if (result.rows.length === 0) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return { id: user.id, username: user.username };
  }
}
