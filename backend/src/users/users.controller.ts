import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AuthGuard } from '../auth/auth.guard';
import { UsersService } from './users.service';

@Controller('api/users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  me(@Req() req: FastifyRequest) {
    return (req as any).user;
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }
}
