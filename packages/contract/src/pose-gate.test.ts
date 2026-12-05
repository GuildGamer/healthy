import { describe, expect, it } from 'vitest';
import {
  normalizePoseGateConfig,
  POSE_GATE_PUSHUPS_DEFAULTS,
  poseGateConfigSchema,
} from './pose-gate.js';

describe('normalizePoseGateConfig', () => {
  it('returns baked defaults for nullish input', () => {
    expect(normalizePoseGateConfig(null)).toEqual(POSE_GATE_PUSHUPS_DEFAULTS);
    expect(normalizePoseGateConfig(undefined)).toEqual(POSE_GATE_PUSHUPS_DEFAULTS);
  });

  it('clamps partial overrides like the mobile normalizer', () => {
    expect(
      normalizePoseGateConfig({
        returnFraction: 0.9,
        returnConfirmFrames: 3.7,
        minRepIntervalMs: -10,
      }),
    ).toEqual({
      ...POSE_GATE_PUSHUPS_DEFAULTS,
      returnFraction: 0.9,
      returnConfirmFrames: 4,
      minRepIntervalMs: 0,
    });
  });

  it('keeps exit at least 0.05 below enter', () => {
    const next = normalizePoseGateConfig({
      enterThreshold: 0.6,
      exitThreshold: 0.7,
    });
    expect(next.enterThreshold).toBe(0.6);
    expect(next.exitThreshold).toBeLessThanOrEqual(next.enterThreshold - 0.05);
  });

  it('accepts the baked defaults under the Zod schema', () => {
    expect(poseGateConfigSchema.parse(POSE_GATE_PUSHUPS_DEFAULTS)).toEqual(
      POSE_GATE_PUSHUPS_DEFAULTS,
    );
  });
});
