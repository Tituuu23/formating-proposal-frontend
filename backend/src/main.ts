import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function resolveAllowedOrigins(): string[] {
  const configured = process.env.CORS_ORIGIN?.split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (configured && configured.length > 0) {
    return configured;
  }

  return [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
  ];
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Required behind Render/Railway/Vercel reverse proxies so req.ip & ThrottlerGuard track real client IPs
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const allowedOrigins = resolveAllowedOrigins();
  app.enableCors({
    origin: (origin, callback) => {
      // Allow server-to-server, curl, and health checks without Origin header
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.includes(normalized)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 3001);
  const host = process.env.HOST?.trim() || '0.0.0.0';
  await app.listen(port, host);
  logger.log(
    `ProkerFlow NestJS API running on http://${host}:${port} (CORS origins: ${allowedOrigins.join(', ')})`,
  );
}

await bootstrap();
