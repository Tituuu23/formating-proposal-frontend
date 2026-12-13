import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return ProkerFlow API info, auth endpoints, and security metadata', () => {
      const info = appController.getApiInfo();
      expect(info.name).toBe('ProkerFlow API');
      expect(info.status).toBe('running');
      expect(info.storage).toBe('PostgreSQL + Prisma ORM');
      expect(info.endpoints.login).toBe('POST /auth/login');
      expect(info.endpoints.register).toBe('POST /auth/register');
      expect(info.endpoints.listProposals).toContain('GET /proposals');
      expect(info.security.length).toBeGreaterThanOrEqual(3);
    });
  });
});
