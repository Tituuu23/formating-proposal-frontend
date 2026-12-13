import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';

describe('ProposalsController', () => {
  let controller: ProposalsController;
  let serviceMock: {
    findAll: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    serviceMock = {
      findAll: vi.fn().mockResolvedValue([
        { id: 1, judulKegiatan: 'TechFest Telkom 2026' },
        { id: 2, judulKegiatan: 'Upgrading Organisasi' },
      ]),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProposalsController],
      providers: [
        { provide: ProposalsService, useValue: serviceMock },
        JwtAuthGuard,
        { provide: JwtService, useValue: { verifyAsync: vi.fn() } },
      ],
    }).compile();

    controller = module.get<ProposalsController>(ProposalsController);
  });

  it('should be defined and delegate findAll to injected service', async () => {
    expect(controller).toBeDefined();
    const result = await controller.findAll();
    expect(result).toHaveLength(2);
    expect(serviceMock.findAll).toHaveBeenCalledWith(undefined, undefined);
  });
});
