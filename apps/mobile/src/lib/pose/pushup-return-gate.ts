/**
 * Spec for native PushupReturnGate (Swift/Kotlin). Live counting runs in the
 * QuickPose module; keep thresholds and branch rules identical.
 *
 * QuickPose's push-up score still arms a rep. The shoulders must travel down
 * and most of the way back to that person's own plank before the exit sample
 * is allowed to complete it. Top and bottom pumps produce no count. When the
 * camera can see elbow bend (side view), the arms must also return near lockout.
 */
import { PUSHUP_DOWN_ANGLE_DEG, PUSHUP_UP_ANGLE_DEG } from './pushup-form';
import {
  QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
  QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
} from './quickpose-threshold-counter';

/** Rolling window of eligible plank tops (ms). */
export const PUSHUP_TOP_WINDOW_MS = 1500;
/** Fraction of the shoulder drop that must be climbed to finish a rep. */
export const PUSHUP_RETURN_FRACTION = 0.75;
/** Consecutive qualifying frames before the return latches. */
export const PUSHUP_RETURN_CONFIRM_FRAMES = 2;
/**
 * Abandon an armed rep that sits below the exit score without a latched
 * return — clears a stuck "Come all the way up."
 */
export const PUSHUP_RETURN_STALL_MS = 1000;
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
  /** Clear the armed flag without counting (top pump or stalled return). */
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
   * When false, still learn the plank-top window when topEligible. Do not arm,
   * complete, abandon, or advance return confirmation.
   */
  mayDecide: boolean;
  /**
   * Plank stance and subject locked — standing / kneeling must not fill the
   * top window.
   */
  topEligible: boolean;
  /**
   * Best-arm elbow angle in degrees, or null when the chain is unreadable.
   * Side-view lockout uses this; front-on views never bend deep enough to arm it.
   */
  elbowAngleDegrees: number | null;
};

type TopSample = {
  y: number;
  atMs: number;
};

/**
 * Decides whether an exit-threshold sample may reach the counter. Learns a
 * per-rep plank top from a short window of eligible frames, confirms the
 * shoulder return over consecutive frames, and abandons a stalled half-rep.
 */
export class PushupReturnGate {
  private topY: number | null = null;
  private bottomY: number | null = null;
  private lastShoulderY: number | null = null;
  private topSamples: TopSample[] = [];
  private returnConfirmFrames = 0;
  private returnLatched = false;
  private exitBelowSinceMs: number | null = null;
  private minElbowAngleDegrees: number | null = null;
  private shallowUntilMs = 0;

  reset(): void {
    this.topY = null;
    this.bottomY = null;
    this.lastShoulderY = null;
    this.topSamples = [];
    this.returnConfirmFrames = 0;
    this.returnLatched = false;
    this.exitBelowSinceMs = null;
    this.minElbowAngleDegrees = null;
    this.shallowUntilMs = 0;
  }

  tick(input: PushupReturnGateTickInput): PushupReturnGateDecision {
    const {
      measure,
      shoulderY,
      bodyExtent,
      nowMs,
      isEntered,
      mayDecide,
      topEligible,
      elbowAngleDegrees,
    } = input;

    const previousShoulder = this.lastShoulderY;
    if (shoulderY != null) {
      this.lastShoulderY = shoulderY;
    }
    const shoulder = shoulderY ?? this.lastShoulderY;

    if (!isEntered && measure < QUICKPOSE_PUSHUP_EXIT_THRESHOLD && topEligible && shoulder != null) {
      const sampleY =
        shoulderY != null && previousShoulder != null
          ? Math.max(shoulderY, previousShoulder)
          : shoulder;
      this.recordTopSample(sampleY, nowMs);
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
    this.trackElbow(elbowAngleDegrees);
    this.updateReturnLatch(shoulder, elbowAngleDegrees);

    if (measure >= QUICKPOSE_PUSHUP_EXIT_THRESHOLD) {
      this.exitBelowSinceMs = null;
      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    return this.decideExit(measure, shoulder, bodyExtent, nowMs);
  }

  private recordTopSample(sampleY: number, nowMs: number): void {
    this.topSamples.push({ y: sampleY, atMs: nowMs });
    const cutoff = nowMs - PUSHUP_TOP_WINDOW_MS;
    this.topSamples = this.topSamples.filter((sample) => sample.atMs >= cutoff);
  }

  private peakTopFromWindow(): number | null {
    if (this.topSamples.length === 0) {
      return null;
    }
    let peak = this.topSamples[0]!.y;
    for (const sample of this.topSamples) {
      if (sample.y < peak) {
        peak = sample.y;
      }
    }
    return peak;
  }

  private beginArmed(shoulder: number | null): void {
    this.topY = this.peakTopFromWindow() ?? shoulder;
    this.bottomY = shoulder ?? this.topY;
    this.returnConfirmFrames = 0;
    this.returnLatched = false;
    this.exitBelowSinceMs = null;
    this.minElbowAngleDegrees = null;
  }

  private expandBottom(shoulder: number | null): void {
    if (shoulder == null) {
      return;
    }
    if (this.bottomY == null || shoulder > this.bottomY) {
      this.bottomY = shoulder;
    }
  }

  private trackElbow(elbowAngleDegrees: number | null): void {
    if (elbowAngleDegrees == null) {
      return;
    }
    if (this.minElbowAngleDegrees == null || elbowAngleDegrees < this.minElbowAngleDegrees) {
      this.minElbowAngleDegrees = elbowAngleDegrees;
    }
  }

  private lockoutRequired(): boolean {
    return (
      this.minElbowAngleDegrees != null && this.minElbowAngleDegrees <= PUSHUP_DOWN_ANGLE_DEG
    );
  }

  private lockoutSatisfied(elbowAngleDegrees: number | null): boolean {
    if (!this.lockoutRequired()) {
      return true;
    }
    return elbowAngleDegrees != null && elbowAngleDegrees >= PUSHUP_UP_ANGLE_DEG;
  }

  private shouldersReturned(shoulder: number): boolean {
    const topY = this.topY;
    const bottomY = this.bottomY;
    if (topY == null || bottomY == null) {
      return false;
    }
    const drop = bottomY - topY;
    const rise = bottomY - shoulder;
    return rise + 1e-9 >= drop * PUSHUP_RETURN_FRACTION;
  }

  private updateReturnLatch(shoulder: number | null, elbowAngleDegrees: number | null): void {
    if (this.returnLatched) {
      return;
    }
    if (shoulder == null || !this.shouldersReturned(shoulder)) {
      this.returnConfirmFrames = 0;
      return;
    }
    if (!this.lockoutSatisfied(elbowAngleDegrees)) {
      return;
    }
    this.returnConfirmFrames += 1;
    if (this.returnConfirmFrames >= PUSHUP_RETURN_CONFIRM_FRAMES) {
      this.returnLatched = true;
      this.exitBelowSinceMs = null;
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

    if (this.returnLatched) {
      // Keep feeding until the counter accepts (min-interval may still block).
      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    if (this.exitBelowSinceMs == null) {
      this.exitBelowSinceMs = nowMs;
    }
    if (nowMs - this.exitBelowSinceMs >= PUSHUP_RETURN_STALL_MS) {
      return this.abandonStalled(shoulder, nowMs);
    }

    return {
      feedMeasure: null,
      abandon: false,
      showGoAllTheWayDown: false,
    };
  }

  private abandonShallow(nowMs: number): PushupReturnGateDecision {
    this.clearArmedGeometry();
    this.shallowUntilMs = nowMs + PUSHUP_SHALLOW_PROMPT_MS;
    return {
      feedMeasure: null,
      abandon: true,
      showGoAllTheWayDown: true,
    };
  }

  private abandonStalled(shoulder: number | null, nowMs: number): PushupReturnGateDecision {
    // Seed from the deepest point so the next arm cannot count a bottom pump
    // against the pre-stall plank top.
    const seedY = this.bottomY ?? shoulder;
    this.clearArmedGeometry();
    this.topSamples = [];
    this.topY = null;
    if (seedY != null) {
      this.recordTopSample(seedY, nowMs);
    }
    return {
      feedMeasure: null,
      abandon: true,
      showGoAllTheWayDown: false,
    };
  }

  private clearArmedGeometry(): void {
    this.bottomY = null;
    this.returnConfirmFrames = 0;
    this.returnLatched = false;
    this.exitBelowSinceMs = null;
    this.minElbowAngleDegrees = null;
  }
}
