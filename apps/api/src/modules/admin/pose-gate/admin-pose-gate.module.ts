import { Module } from '@nestjs/common';
import { PoseGateModule } from '../../shared-modules/pose-gate/index.js';
import { AdminPoseGateController } from './admin-pose-gate.controller.js';

@Module({
  imports: [PoseGateModule],
  controllers: [AdminPoseGateController],
})
export class AdminPoseGateModule {}
