import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import type { AiProposalDraftResponse } from './ai.types.js';
import { GenerateProposalDraftDto } from './dto/generate-proposal-draft.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('proposal-draft')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  generateProposalDraft(
    @Body() dto: GenerateProposalDraftDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<AiProposalDraftResponse> {
    return this.aiService.generateProposalDraft(dto, req.user);
  }
}
