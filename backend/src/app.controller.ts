import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import {
  AppService,
  type ApiInfoResponse,
  type HealthCheckResponse,
} from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getApiInfo(): ApiInfoResponse {
    return this.appService.getApiInfo();
  }

  @Get('health')
  @SkipThrottle()
  getHealth(): Promise<HealthCheckResponse> {
    return this.appService.getHealth();
  }
}
