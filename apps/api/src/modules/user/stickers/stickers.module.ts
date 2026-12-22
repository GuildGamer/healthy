import { Module } from '@nestjs/common';
import { StickerAwardService } from './sticker-award.service.js';
import { StickerBackfillService } from './sticker-backfill.service.js';
import { StickerRarityScheduler } from './sticker-rarity-scheduler.js';
import { StickerRarityService } from './sticker-rarity.service.js';
import { StickersController } from './stickers.controller.js';
import { StickersService } from './stickers.service.js';

@Module({
  controllers: [StickersController],
  providers: [
    StickerAwardService,
    StickerRarityService,
    StickerRarityScheduler,
    StickerBackfillService,
    StickersService,
  ],
  exports: [StickerAwardService, StickerRarityService, StickerBackfillService, StickersService],
})
export class StickersModule {}
