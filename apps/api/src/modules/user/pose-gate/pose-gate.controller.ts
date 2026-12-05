import { Controller } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { Public } from '@thallesp/nestjs-better-auth';
import { appContract } from '@product/contract';
import { PoseGateService } from '../../shared-modules/pose-gate/index.js';

@Controller()
@Public()
export class UserPoseGateController {
  constructor(private readonly poseGate: PoseGateService) {}

  @Implement(appContract.getPoseGateConfig)
  getPoseGateConfig() {
    return implement(appContract.getPoseGateConfig).handler(async () => {
      const poseGate = await this.poseGate.getPublicMap();
      return { poseGate };
    });
  }
}
