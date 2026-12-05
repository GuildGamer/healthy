import { Module } from '@nestjs/common';
import { PoseGateModule as SharedPoseGateModule } from '../../shared-modules/pose-gate/index.js';
import { UserPoseGateController } from './pose-gate.controller.js';

@Module({
  imports: [SharedPoseGateModule],
  controllers: [UserPoseGateController],
})
export class UserPoseGateModule {}
