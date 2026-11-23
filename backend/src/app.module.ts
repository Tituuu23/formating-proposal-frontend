import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProposalsModule } from './proposals/proposals.module.js';

@Module({
  imports: [ProposalsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
