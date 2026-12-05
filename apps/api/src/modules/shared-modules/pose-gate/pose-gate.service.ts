import { Inject, Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import type {
  AdminPoseGateSetting,
  PoseGateByMetric,
  PoseGateConfig,
  PoseGateMetric,
  UpsertAdminPoseGateSettingInput,
} from '@product/contract';
import {
  normalizePoseGateConfig,
  POSE_GATE_PUSHUPS_DEFAULTS,
  poseGateMetricSchema,
} from '@product/contract';
import type { PrismaClient, PoseGateSetting } from '@product/db';
import {
  type AuthenticatedAdmin,
  requireAdminPermission,
} from '../../../shared/types/authenticated-admin.js';
import { PRISMA } from '../database/prisma.tokens.js';

const BAKED_BY_METRIC: Partial<Record<PoseGateMetric, PoseGateConfig>> = {
  pushups: { ...POSE_GATE_PUSHUPS_DEFAULTS },
};

@Injectable()
export class PoseGateService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  /** Always returns a normalized map; missing metrics use baked defaults when known. */
  async getPublicMap(): Promise<PoseGateByMetric> {
    const rows = await this.prisma.poseGateSetting.findMany();
    const map: PoseGateByMetric = {};

    for (const [metric, defaults] of Object.entries(BAKED_BY_METRIC) as [
      PoseGateMetric,
      PoseGateConfig,
    ][]) {
      map[metric] = { ...defaults };
    }

    for (const row of rows) {
      const parsed = poseGateMetricSchema.safeParse(row.metric);
      if (!parsed.success) {
        continue;
      }
      map[parsed.data] = normalizePoseGateConfig(this.rowToConfig(row));
    }

    return map;
  }

  async list(
    currentAdmin: AuthenticatedAdmin | null | undefined,
  ): Promise<{ settings: AdminPoseGateSetting[] }> {
    requireAdminPermission(currentAdmin, 'content');

    const rows = await this.prisma.poseGateSetting.findMany({
      orderBy: { metric: 'asc' },
    });
    const byMetric = new Map<PoseGateMetric, AdminPoseGateSetting>();
    for (const row of rows) {
      const dto = this.toAdminDto(row);
      if (dto) {
        byMetric.set(dto.metric, dto);
      }
    }

    const settings: AdminPoseGateSetting[] = [];
    for (const [metric, defaults] of Object.entries(BAKED_BY_METRIC) as [
      PoseGateMetric,
      PoseGateConfig,
    ][]) {
      const existing = byMetric.get(metric);
      if (existing) {
        settings.push(existing);
        byMetric.delete(metric);
        continue;
      }
      settings.push({
        metric,
        ...defaults,
        updatedAt: new Date(0).toISOString(),
      });
    }

    for (const leftover of byMetric.values()) {
      settings.push(leftover);
    }

    settings.sort((left, right) => left.metric.localeCompare(right.metric));
    return { settings };
  }

  async upsert(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: UpsertAdminPoseGateSettingInput,
  ): Promise<{ setting: AdminPoseGateSetting }> {
    requireAdminPermission(currentAdmin, 'content');
    const config = normalizePoseGateConfig(input);

    const row = await this.prisma.poseGateSetting.upsert({
      where: { metric: input.metric },
      create: {
        metric: input.metric,
        ...config,
      },
      update: config,
    });

    const setting = this.toAdminDto(row);
    if (!setting) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', {
        message: 'Pose gate setting could not be mapped',
      });
    }
    return { setting };
  }

  async reset(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    metric: PoseGateMetric,
  ): Promise<{ setting: AdminPoseGateSetting }> {
    requireAdminPermission(currentAdmin, 'content');
    const defaults = BAKED_BY_METRIC[metric] ?? POSE_GATE_PUSHUPS_DEFAULTS;
    return this.upsert(currentAdmin, { metric, ...defaults });
  }

  private rowToConfig(row: PoseGateSetting): PoseGateConfig {
    return {
      returnFraction: row.returnFraction,
      returnConfirmFrames: row.returnConfirmFrames,
      minRepIntervalMs: row.minRepIntervalMs,
      enterThreshold: row.enterThreshold,
      exitThreshold: row.exitThreshold,
    };
  }

  private toAdminDto(row: PoseGateSetting): AdminPoseGateSetting | null {
    const parsed = poseGateMetricSchema.safeParse(row.metric);
    if (!parsed.success) {
      return null;
    }
    return {
      metric: parsed.data,
      ...normalizePoseGateConfig(this.rowToConfig(row)),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
