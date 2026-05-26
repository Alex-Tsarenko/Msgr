import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import { join } from 'path';
import { existsSync, readdirSync } from 'fs';
import { AppModule } from './app.module';

async function bootstrap() {
  const adapter = new FastifyAdapter({ logger: true });

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    adapter,
  );

  await app.register(fastifyCookie, {
    secret: process.env.SESSION_SECRET || 'default_secret',
  });

  const staticRoot = join(__dirname, '..', '..', 'frontend');
  console.log('[Static] root:', staticRoot);
  console.log('[Static] exists:', existsSync(staticRoot));
  if (existsSync(staticRoot)) {
    console.log('[Static] contents:', readdirSync(staticRoot));
  }

  app.useStaticAssets({
    root: staticRoot,
  });

  const port = parseInt(process.env.PORT || '3000', 10);
  const host = process.env.HOST || '0.0.0.0';

  await app.listen(port, host);
  console.log(`Server running on http://${host}:${port}`);
}

bootstrap();
