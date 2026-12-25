import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('AppController', () => {
  let appController: AppController;
  let prismaMock: { $queryRaw: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    prismaMock = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return ProkerFlow API info, auth endpoints, and security metadata', () => {
      const info = appController.getApiInfo();
      expect(info.name).toBe('ProkerFlow API');
      expect(info.status).toBe('running');
      expect(info.storage).toBe('PostgreSQL + Prisma ORM');
      expect(info.endpoints.health).toBe('GET /health');
      expect(info.endpoints.login).toBe('POST /auth/login');
      expect(info.endpoints.register).toBe('POST /auth/register');
      expect(info.endpoints.aiProposalDraft).toContain('POST /ai/proposal-draft');
      expect(info.endpoints.listProposals).toContain('GET /proposals');
      expect(info.security.length).toBeGreaterThanOrEqual(4);
    });

    it('should return ok on GET /health when PostgreSQL responds', async () => {
      const health = await appController.getHealth();
      expect(health.status).toBe('ok');
      expect(health.database).toBe('connected');
      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
    });
  });
});
