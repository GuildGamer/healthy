import { Module } from '@nestjs/common';
import { BadgeAwardService } from './badge-award.service.js';
import { BadgeBackfillService } from './badge-backfill.service.js';
import { BadgeRarityScheduler } from './badge-rarity-scheduler.js';
import { BadgeRarityService } from './badge-rarity.service.js';
import { BadgesController } from './badges.controller.js';
import { BadgesService } from './badges.service.js';

@Module({
  controllers: [BadgesController],
  providers: [
    BadgeAwardService,
    BadgeRarityService,
    BadgeRarityScheduler,
    BadgeBackfillService,
    BadgesService,
  ],
  exports: [BadgeAwardService, BadgeRarityService, BadgeBackfillService, BadgesService],
})
export class BadgesModule {}
