import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ENVIRONMENT } from '../../shared-modules/config/config.tokens.js';
import type { Environment } from '../../shared-modules/config/environment.js';
import { BadgeRarityService } from './badge-rarity.service.js';

/**
 * Once a day is enough: the snapshot is a count, and a retry the same day
 * overwrites the same unique rows.
 */
@Injectable()
export class BadgeRarityScheduler {
  private readonly logger = new Logger(BadgeRarityScheduler.name);
  private isRunning = false;

  constructor(
    @Inject(ENVIRONMENT) private readonly environment: Environment,
    private readonly rarity: BadgeRarityService,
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
        `Wrote ${result.rowsWritten} badge rarity rows for ${result.activeMembers} active members`,
      );
    } catch (error) {
      this.logger.error('Badge rarity recompute failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}
