import { Module } from '@nestjs/common';
import { PoseGateService } from './pose-gate.service.js';

@Module({
  providers: [PoseGateService],
  exports: [PoseGateService],
})
export class PoseGateModule {}
