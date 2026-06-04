import { Controller, Get, Post, Req, UseGuards, BadRequestException, HttpCode, HttpStatus } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { UsersService } from './users.service';
import { UploadsService } from '../uploads/uploads.service';
import { EventsService } from '../events/events.service';

@Controller('api/users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(
    private usersService: UsersService,
    private uploadsService: UploadsService,
    private eventsService: EventsService,
  ) {}

  @Get('me')
  async me(@Req() req: FastifyRequest) {
    const user = (req as any).user;
    return this.usersService.findById(user.id);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Post('me/avatar')
  @HttpCode(HttpStatus.OK)
  async uploadAvatar(@Req() req: FastifyRequest) {
    const user = (req as any).user;
    const file = await (req as any).file();
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const buffer = await file.toBuffer();
    const avatarUrl = await this.uploadsService.saveAvatar(buffer, file.filename, 'avatars');
    const updated = await this.usersService.updateAvatar(user.id, avatarUrl);

    this.eventsService.broadcast('user_updated', updated);

    return updated;
  }
}
