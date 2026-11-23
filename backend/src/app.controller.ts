import { Controller, Get } from '@nestjs/common';
import { AppService, type ApiInfoResponse } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getApiInfo(): ApiInfoResponse {
    return this.appService.getApiInfo();
  }
}
