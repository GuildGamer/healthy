import { Module } from '@nestjs/common';
import { ChallengesModule } from '../challenges/index.js';
import { MatchesModule } from '../matches/index.js';
import { BadgesModule } from '../badges/index.js';
import { PointsModule } from '../points/index.js';
import { StreakModule } from '../streak/index.js';
import { PracticeController } from './practice.controller.js';
import { PracticeService } from './practice.service.js';

@Module({
  imports: [StreakModule, MatchesModule, ChallengesModule, BadgesModule, PointsModule],
  controllers: [PracticeController],
  providers: [PracticeService],
  exports: [PracticeService],
})
export class PracticeModule {}
