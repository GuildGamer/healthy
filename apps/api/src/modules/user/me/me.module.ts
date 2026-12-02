import { Module } from '@nestjs/common';
import { ConfigModule } from '../../shared-modules/config/index.js';
import { SubscriptionsModule } from '../../shared-modules/subscriptions/index.js';
import { MeController } from './me.controller.js';
import { MeService } from './me.service.js';

@Module({
  imports: [ConfigModule, SubscriptionsModule],
  controllers: [MeController],
  providers: [MeService],
  exports: [MeService],
})
export class MeModule {}
