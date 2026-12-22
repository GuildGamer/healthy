import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ENVIRONMENT } from '../../shared-modules/config/config.tokens.js';
import type { Environment } from '../../shared-modules/config/environment.js';
import { StickerRarityService } from './sticker-rarity.service.js';

/**
 * Once a day is enough: the snapshot is a count, and a retry the same day
 * overwrites the same unique rows.
 */
@Injectable()
export class StickerRarityScheduler {
  private readonly logger = new Logger(StickerRarityScheduler.name);
  private isRunning = false;

  constructor(
    @Inject(ENVIRONMENT) private readonly environment: Environment,
    private readonly rarity: StickerRarityService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async tick(): Promise<void> {
    if (this.environment.schedulerMode !== 'in_process') {
      return;
    }

    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    try {
      const result = await this.rarity.recompute();
      this.logger.log(
        `Wrote ${result.rowsWritten} sticker rarity rows for ${result.activeMembers} active members`,
      );
    } catch (error) {
      this.logger.error('Sticker rarity recompute failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}
