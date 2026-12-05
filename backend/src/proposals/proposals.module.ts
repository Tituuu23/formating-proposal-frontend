import { Module } from '@nestjs/common';
import { ProposalsStatsController } from './proposals-stats.controller.js';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';

@Module({
  controllers: [ProposalsStatsController, ProposalsController],
  providers: [ProposalsService],
})
export class ProposalsModule {}
