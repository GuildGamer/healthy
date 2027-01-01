import { Module } from '@nestjs/common';
import { PointsAwardService } from './points-award.service.js';

@Module({
  providers: [PointsAwardService],
  exports: [PointsAwardService],
})
export class PointsModule {}
