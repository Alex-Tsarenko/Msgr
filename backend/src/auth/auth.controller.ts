import { Controller, Post, Body, Req, Res, HttpCode, HttpStatus } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { AuthService } from './auth.service';
import { SessionStore } from './session.store';

@Controller('api/auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private sessionStore: SessionStore,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() body: { username: string; password: string },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const user = await this.authService.register(body.username, body.password);
    const sessionId = uuidv4();
    this.sessionStore.set(sessionId, user);

    reply.setCookie('session', sessionId, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      maxAge: parseInt(process.env.SESSION_MAX_AGE || '86400', 10),
    });

    return user;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: { username: string; password: string },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const user = await this.authService.login(body.username, body.password);
    const sessionId = uuidv4();
    this.sessionStore.set(sessionId, user);

    reply.setCookie('session', sessionId, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      maxAge: parseInt(process.env.SESSION_MAX_AGE || '86400', 10),
    });

    return user;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const sessionId = (req as any).cookies?.session;
    if (sessionId) {
      this.sessionStore.delete(sessionId);
    }
    reply.clearCookie('session', { path: '/' });
    return { ok: true };
  }
}
