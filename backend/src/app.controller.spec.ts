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
    it('should return ProkerFlow API info and endpoints', () => {
      const info = appController.getApiInfo();
      expect(info.name).toBe('ProkerFlow API');
      expect(info.status).toBe('running');
      expect(info.storage).toBe('PostgreSQL + Prisma ORM');
      expect(info.endpoints.listProposals).toBe('GET /proposals');
      expect(info.endpoints.proposalStats).toBe('GET /proposals/stats');
    });
  });
});
