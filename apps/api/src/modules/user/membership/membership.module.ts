import { Module } from '@nestjs/common';
import { AppleModule } from '../../shared-modules/apple/index.js';
import { GoogleModule } from '../../shared-modules/google/index.js';
import { SubscriptionsModule } from '../../shared-modules/subscriptions/index.js';
import { MembershipOfferController } from './membership-offer.controller.js';
import { MembershipOfferService } from './membership-offer.service.js';

@Module({
  imports: [SubscriptionsModule, AppleModule, GoogleModule],
  controllers: [MembershipOfferController],
  providers: [MembershipOfferService],
})
export class MembershipModule {}
