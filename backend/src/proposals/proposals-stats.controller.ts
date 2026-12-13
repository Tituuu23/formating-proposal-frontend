import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ProposalsService } from './proposals.service.js';

@Controller('proposals')
@UseGuards(JwtAuthGuard)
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
