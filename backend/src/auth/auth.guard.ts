import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { SessionStore } from './session.store';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private sessionStore: SessionStore) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const sessionId = request.cookies?.session;

    if (!sessionId) {
      throw new UnauthorizedException();
    }

    const user = this.sessionStore.get(sessionId);
    if (!user) {
      throw new UnauthorizedException();
    }

    request.user = user;
    return true;
  }
}
