/**
 * Spec for native PushupReturnGate (Swift/Kotlin). Live counting runs in the
 * QuickPose module; keep thresholds and branch rules identical.
 *
 * QuickPose's push-up score still arms a rep. The shoulders must travel down
 * and most of the way back to that person's own plank before the exit sample
 * is allowed to complete it. Top and bottom pumps produce no count.
 */
import {
  QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
  QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
} from './quickpose-threshold-counter';

/** Shoulder must stay this still (normalized y) to learn the plank top. */
export const PUSHUP_TOP_STILL_EPSILON = 0.008;
/** How long the shoulders must hold still before sampling the top. */
export const PUSHUP_TOP_STILL_MS = 200;
/** Accept a slightly lower top sample within this band of the saved top. */
export const PUSHUP_TOP_BAND = 0.015;
/** Fraction of the shoulder drop that must be climbed to finish a rep. */
export const PUSHUP_RETURN_FRACTION = 0.75;
/** How long the return must hold before the exit sample may complete. */
export const PUSHUP_RETURN_HOLD_MS = 150;
/** Keep "Go all the way down." readable after a refused top pump. */
export const PUSHUP_SHALLOW_PROMPT_MS = 1000;

const MIN_DROP_FLOOR = 0.02;
const MIN_DROP_CEILING = 0.055;
const MIN_DROP_BODY_FRACTION = 0.08;

/** Shown after a shallow bounce that never left the top. */
export const PUSHUP_GO_ALL_THE_WAY_DOWN = 'Go all the way down.';

export function minShoulderDropForBody(bodyExtent: number): number {
  return Math.min(MIN_DROP_CEILING, Math.max(MIN_DROP_FLOOR, bodyExtent * MIN_DROP_BODY_FRACTION));
}

export type PushupReturnGateDecision = {
  /** Pass into ThresholdCounter.tick; null means swallow this sample. */
  feedMeasure: number | null;
  /** Clear the armed flag without counting (top pump). */
  abandon: boolean;
  /** Banner: Go all the way down. */
  showGoAllTheWayDown: boolean;
};

export type PushupReturnGateTickInput = {
  measure: number;
  /** Null when landmarks are missing — hold the last shoulder reading. */
  shoulderY: number | null;
  bodyExtent: number;
  nowMs: number;
  /** Counter armed state before this frame's tick. */
  isEntered: boolean;
  /**
   * When false, only learn the plank top. Do not arm, complete, abandon, or
   * advance the return hold timer.
   */
  mayDecide: boolean;
};

/**
 * Decides whether an exit-threshold sample may reach the counter. Learns the
 * person's plank top while the score is low and they are not in a half-rep.
 */
export class PushupReturnGate {
  private topY: number | null = null;
  private bottomY: number | null = null;
  private lastShoulderY: number | null = null;
  private stillAnchorY: number | null = null;
  private stillSinceMs = 0;
  private returnSinceMs: number | null = null;
  private shallowUntilMs = 0;

  reset(): void {
    this.topY = null;
    this.bottomY = null;
    this.lastShoulderY = null;
    this.stillAnchorY = null;
    this.stillSinceMs = 0;
    this.returnSinceMs = null;
    this.shallowUntilMs = 0;
  }

  tick(input: PushupReturnGateTickInput): PushupReturnGateDecision {
    const { measure, shoulderY, bodyExtent, nowMs, isEntered, mayDecide } = input;

    if (shoulderY != null) {
      this.lastShoulderY = shoulderY;
    }
    const shoulder = shoulderY ?? this.lastShoulderY;

    if (!isEntered && measure < QUICKPOSE_PUSHUP_EXIT_THRESHOLD) {
      this.learnTop(shoulder, nowMs);
    }

    if (!mayDecide) {
      return {
        feedMeasure: null,
        abandon: false,
        showGoAllTheWayDown: nowMs < this.shallowUntilMs,
      };
    }

    if (!isEntered) {
      if (measure > QUICKPOSE_PUSHUP_ENTER_THRESHOLD) {
        this.beginArmed(shoulder);
        this.shallowUntilMs = 0;
        return {
          feedMeasure: measure,
          abandon: false,
          showGoAllTheWayDown: false,
        };
      }

      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: nowMs < this.shallowUntilMs,
      };
    }

    this.expandBottom(shoulder);

    if (measure >= QUICKPOSE_PUSHUP_EXIT_THRESHOLD) {
      this.returnSinceMs = null;
      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    return this.decideExit(measure, shoulder, bodyExtent, nowMs);
  }

  private learnTop(shoulder: number | null, nowMs: number): void {
    if (shoulder == null) {
      return;
    }

    if (this.stillAnchorY == null || Math.abs(shoulder - this.stillAnchorY) > PUSHUP_TOP_STILL_EPSILON) {
      this.stillAnchorY = shoulder;
      this.stillSinceMs = nowMs;
      return;
    }

    if (nowMs - this.stillSinceMs < PUSHUP_TOP_STILL_MS) {
      return;
    }

    this.tryUpdateTop(shoulder);
  }

  private tryUpdateTop(sampleY: number): void {
    if (this.topY == null) {
      this.topY = sampleY;
      return;
    }

    if (sampleY <= this.topY) {
      this.topY = sampleY;
      return;
    }

    if (sampleY - this.topY <= PUSHUP_TOP_BAND) {
      this.topY = 0.8 * this.topY + 0.2 * sampleY;
    }
  }

  private beginArmed(shoulder: number | null): void {
    if (this.topY == null && shoulder != null) {
      this.topY = shoulder;
    }
    this.bottomY = shoulder ?? this.topY;
    this.returnSinceMs = null;
  }

  private expandBottom(shoulder: number | null): void {
    if (shoulder == null) {
      return;
    }
    if (this.bottomY == null || shoulder > this.bottomY) {
      this.bottomY = shoulder;
    }
  }

  private decideExit(
    measure: number,
    shoulder: number | null,
    bodyExtent: number,
    nowMs: number,
  ): PushupReturnGateDecision {
    const topY = this.topY;
    const bottomY = this.bottomY;

    if (topY == null || bottomY == null || shoulder == null) {
      return this.abandonShallow(nowMs);
    }

    const drop = bottomY - topY;
    const minDrop = minShoulderDropForBody(bodyExtent);
    if (drop < minDrop) {
      return this.abandonShallow(nowMs);
    }

    const rise = bottomY - shoulder;
    // Prefer multiply over divide so 0.75 of an 0.08 drop still qualifies.
    if (rise + 1e-9 < drop * PUSHUP_RETURN_FRACTION) {
      this.returnSinceMs = null;
      return {
        feedMeasure: null,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    if (this.returnSinceMs == null) {
      this.returnSinceMs = nowMs;
    }

    if (nowMs - this.returnSinceMs < PUSHUP_RETURN_HOLD_MS) {
      return {
        feedMeasure: null,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    // Keep bottomY until the next arm or abandon — the counter may still be
    // inside its min-interval window and leave the half-rep armed.
    return {
      feedMeasure: measure,
      abandon: false,
      showGoAllTheWayDown: false,
    };
  }

  private abandonShallow(nowMs: number): PushupReturnGateDecision {
    this.bottomY = null;
    this.returnSinceMs = null;
    this.shallowUntilMs = nowMs + PUSHUP_SHALLOW_PROMPT_MS;
    return {
      feedMeasure: null,
      abandon: true,
      showGoAllTheWayDown: true,
    };
  }
}
