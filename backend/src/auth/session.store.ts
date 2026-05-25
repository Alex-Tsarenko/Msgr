import { Injectable } from '@nestjs/common';

export interface SessionUser {
  id: number;
  username: string;
}

@Injectable()
export class SessionStore {
  private sessions = new Map<string, SessionUser>();

  set(sessionId: string, user: SessionUser) {
    this.sessions.set(sessionId, user);
  }

  get(sessionId: string): SessionUser | undefined {
    return this.sessions.get(sessionId);
  }

  delete(sessionId: string) {
    this.sessions.delete(sessionId);
  }
}
