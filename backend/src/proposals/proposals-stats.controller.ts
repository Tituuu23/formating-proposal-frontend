import { Controller, Get, Query } from '@nestjs/common';
import { ProposalsService } from './proposals.service.js';

@Controller('proposals')
export class ProposalsStatsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Get('stats')
  getStats(
    @Query('status') status?: string,
    @Query('isPrioritas') isPrioritas?: string,
  ) {
    return this.proposalsService.getStats(status, isPrioritas);
  }
}
