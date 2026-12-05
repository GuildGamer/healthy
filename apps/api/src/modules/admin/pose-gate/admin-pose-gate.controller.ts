import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { adminContract } from '@product/contract';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import { AdminAuth } from '../../shared-modules/auth/admin.decorators.js';
import { PoseGateService } from '../../shared-modules/pose-gate/index.js';

@Controller()
@AdminAuth('content')
export class AdminPoseGateController {
  constructor(private readonly poseGate: PoseGateService) {}

  @Implement(adminContract.listPoseGateSettings)
  listPoseGateSettings(@Req() request: RequestWithAuth) {
    const admin = request.admin ?? null;
    return implement(adminContract.listPoseGateSettings).handler(async () => {
      return this.poseGate.list(admin);
    });
  }

  @Implement(adminContract.upsertPoseGateSetting)
  upsertPoseGateSetting(@Req() request: RequestWithAuth) {
    const admin = request.admin ?? null;
    return implement(adminContract.upsertPoseGateSetting).handler(async ({ input }) => {
      return this.poseGate.upsert(admin, input);
    });
  }

  @Implement(adminContract.resetPoseGateSetting)
  resetPoseGateSetting(@Req() request: RequestWithAuth) {
    const admin = request.admin ?? null;
    return implement(adminContract.resetPoseGateSetting).handler(async ({ input }) => {
      return this.poseGate.reset(admin, input.metric);
    });
  }
}
