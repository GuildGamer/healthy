import { Module } from '@nestjs/common';
import { StickerAwardService } from './sticker-award.service.js';
import { StickerBackfillService } from './sticker-backfill.service.js';
import { StickerRarityScheduler } from './sticker-rarity-scheduler.js';
import { StickerRarityService } from './sticker-rarity.service.js';

@Module({
  providers: [
    StickerAwardService,
    StickerRarityService,
    StickerRarityScheduler,
    StickerBackfillService,
  ],
  exports: [StickerAwardService, StickerRarityService, StickerBackfillService],
})
export class StickersModule {}
