/**
 * Runtime knobs for the push-up return gate lab. Defaults match the baked
 * native constants; preview builds may override via the camera prop.
 */

export type PushupGateConfig = {
  returnFraction: number;
  returnConfirmFrames: number;
  minRepIntervalMs: number;
  enterThreshold: number;
  exitThreshold: number;
};

/** Keep in sync with pushup-return-gate / quickpose-threshold-counter defaults. */
export const DEFAULT_PUSHUP_GATE_CONFIG: PushupGateConfig = {
  returnFraction: 0.75,
  returnConfirmFrames: 2,
  minRepIntervalMs: 280,
  enterThreshold: 0.7,
  exitThreshold: 0.3,
};

export type PushupGateDebugDecision =
  | 'idle'
  | 'armed'
  | 'waitingReturn'
  | 'complete'
  | 'shallow'
  | 'stall'
  | 'blocked';

export type PushupGateDebugSnapshot = {
  returnLatched: boolean;
  confirmFrames: number;
  riseFraction: number | null;
  decision: PushupGateDebugDecision;
};

/** Clamp and fill missing keys so a partial JS prop cannot poison native. */
export function normalizePushupGateConfig(
  input: Partial<PushupGateConfig> | null | undefined,
): PushupGateConfig {
  const base = DEFAULT_PUSHUP_GATE_CONFIG;
  if (input == null) {
    return { ...base };
  }

  const enter = finiteOr(input.enterThreshold, base.enterThreshold);
  const exit = finiteOr(input.exitThreshold, base.exitThreshold);
  return {
    returnFraction: clamp(finiteOr(input.returnFraction, base.returnFraction), 0.4, 1),
    returnConfirmFrames: Math.max(
      1,
      Math.round(finiteOr(input.returnConfirmFrames, base.returnConfirmFrames)),
    ),
    minRepIntervalMs: Math.max(
      0,
      Math.round(finiteOr(input.minRepIntervalMs, base.minRepIntervalMs)),
    ),
    enterThreshold: clamp(enter, 0.4, 0.95),
    exitThreshold: clamp(Math.min(exit, enter - 0.05), 0.05, 0.7),
  };
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value != null && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
