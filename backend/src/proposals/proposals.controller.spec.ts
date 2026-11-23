import { Test, TestingModule } from '@nestjs/testing';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';

describe('ProposalsController', () => {
  let controller: ProposalsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProposalsController],
      providers: [ProposalsService],
    }).compile();

    controller = module.get<ProposalsController>(ProposalsController);
  });

  it('should be defined and delegate findAll to injected service', () => {
    expect(controller).toBeDefined();
    expect(controller.findAll().length).toBe(2);
  });
});
