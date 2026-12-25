import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const allowedOrigins = configureApp(app);

  const port = Number(process.env.PORT ?? 3001);
  const host = process.env.HOST?.trim() || '0.0.0.0';
  await app.listen(port, host);
  logger.log(
    `ProkerFlow NestJS API running on http://${host}:${port} (CORS origins: ${allowedOrigins.join(', ')})`,
  );
}

await bootstrap();
