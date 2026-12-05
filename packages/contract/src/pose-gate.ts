import { oc } from '@orpc/contract';
import { z } from 'zod';
import { POSE_METRICS } from './match-board.js';

/** Baked defaults — keep in sync with apps/mobile pushup-gate-config. */
export const POSE_GATE_PUSHUPS_DEFAULTS = {
  returnFraction: 0.8,
  returnConfirmFrames: 2,
  minRepIntervalMs: 240,
  enterThreshold: 0.7,
  exitThreshold: 0.3,
} as const;

export const poseGateMetricSchema = z.enum(POSE_METRICS);

export const poseGateConfigSchema = z
  .object({
    returnFraction: z.number().min(0.4).max(1),
    returnConfirmFrames: z.number().int().min(1).max(30),
    minRepIntervalMs: z.number().int().min(0).max(5_000),
    enterThreshold: z.number().min(0.4).max(0.95),
    exitThreshold: z.number().min(0.05).max(0.7),
  })
  .superRefine((value, context) => {
    if (value.exitThreshold > value.enterThreshold - 0.05) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'exitThreshold must be at least 0.05 below enterThreshold',
        path: ['exitThreshold'],
      });
    }
  });

/** Clamp partial input to a safe full config (mirrors mobile normalize). */
export function normalizePoseGateConfig(
  input: Partial<z.infer<typeof poseGateConfigSchema>> | null | undefined,
  defaults: z.infer<typeof poseGateConfigSchema> = POSE_GATE_PUSHUPS_DEFAULTS,
): z.infer<typeof poseGateConfigSchema> {
  const enter =
    input?.enterThreshold != null && Number.isFinite(input.enterThreshold)
      ? clamp(input.enterThreshold, 0.4, 0.95)
      : defaults.enterThreshold;
  const exitRaw =
    input?.exitThreshold != null && Number.isFinite(input.exitThreshold)
      ? input.exitThreshold
      : defaults.exitThreshold;
  return {
    returnFraction: clamp(
      finiteOr(input?.returnFraction, defaults.returnFraction),
      0.4,
      1,
    ),
    returnConfirmFrames: Math.max(
      1,
      Math.round(finiteOr(input?.returnConfirmFrames, defaults.returnConfirmFrames)),
    ),
    minRepIntervalMs: Math.max(
      0,
      Math.round(finiteOr(input?.minRepIntervalMs, defaults.minRepIntervalMs)),
    ),
    enterThreshold: enter,
    exitThreshold: clamp(Math.min(exitRaw, enter - 0.05), 0.05, 0.7),
  };
}

export const poseGateByMetricSchema = z.record(poseGateMetricSchema, poseGateConfigSchema);

export const getPoseGateConfigContract = oc
  .route({ method: 'GET', path: '/pose/gate-config' })
  .output(z.object({ poseGate: poseGateByMetricSchema }));

export const adminPoseGateSettingSchema = poseGateConfigSchema.and(
  z.object({
    metric: poseGateMetricSchema,
    updatedAt: z.string().datetime(),
  }),
);

export const listAdminPoseGateSettingsOutputSchema = z.object({
  settings: z.array(adminPoseGateSettingSchema),
});

export const upsertAdminPoseGateSettingInputSchema = poseGateConfigSchema.and(
  z.object({
    metric: poseGateMetricSchema,
  }),
);

export const upsertAdminPoseGateSettingOutputSchema = z.object({
  setting: adminPoseGateSettingSchema,
});

export const listAdminPoseGateSettingsContract = oc
  .route({ method: 'GET', path: '/admin/pose-gate' })
  .output(listAdminPoseGateSettingsOutputSchema);

export const upsertAdminPoseGateSettingContract = oc
  .route({ method: 'PUT', path: '/admin/pose-gate' })
  .input(upsertAdminPoseGateSettingInputSchema)
  .output(upsertAdminPoseGateSettingOutputSchema);

export const resetAdminPoseGateSettingInputSchema = z.object({
  metric: poseGateMetricSchema,
});

export const resetAdminPoseGateSettingContract = oc
  .route({ method: 'POST', path: '/admin/pose-gate/reset' })
  .input(resetAdminPoseGateSettingInputSchema)
  .output(upsertAdminPoseGateSettingOutputSchema);

export type PoseGateConfig = z.infer<typeof poseGateConfigSchema>;
export type PoseGateByMetric = z.infer<typeof poseGateByMetricSchema>;
export type PoseGateMetric = z.infer<typeof poseGateMetricSchema>;
export type AdminPoseGateSetting = z.infer<typeof adminPoseGateSettingSchema>;
export type UpsertAdminPoseGateSettingInput = z.infer<
  typeof upsertAdminPoseGateSettingInputSchema
>;

function finiteOr(value: number | undefined, fallback: number): number {
  return value != null && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
