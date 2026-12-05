/**
 * Spec for native PushupReturnGate (Swift/Kotlin). Live counting runs in the
 * QuickPose module; keep thresholds and branch rules identical.
 *
 * QuickPose's push-up score arms a rep at depth. The shoulders must travel
 * down and most of the way back to that person's own plank; a latched return
 * completes the rep immediately via a synthetic exit sample — do not wait for
 * the live score to fall below the exit threshold. Top and bottom pumps
 * produce no count. When the camera can see elbow bend (side view), the arms
 * must also return near lockout.
 */
import { PUSHUP_DOWN_ANGLE_DEG, PUSHUP_UP_ANGLE_DEG } from './pushup-form';
import {
  DEFAULT_PUSHUP_GATE_CONFIG,
  normalizePushupGateConfig,
  type PushupGateConfig,
  type PushupGateDebugDecision,
  type PushupGateDebugSnapshot,
} from './pushup-gate-config';

/** Rolling window of eligible plank tops (ms). */
export const PUSHUP_TOP_WINDOW_MS = 1500;
/** Fraction of the shoulder drop that must be climbed to finish a rep. */
export const PUSHUP_RETURN_FRACTION = DEFAULT_PUSHUP_GATE_CONFIG.returnFraction;
/** Consecutive qualifying frames before the return latches. */
export const PUSHUP_RETURN_CONFIRM_FRAMES = DEFAULT_PUSHUP_GATE_CONFIG.returnConfirmFrames;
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
 * Learns a per-rep plank top from eligible frames, confirms the shoulder
 * return over consecutive frames, completes on latch (without waiting for a
 * late QuickPose exit score), and abandons shallow or stalled half-reps.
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

  private returnFraction = DEFAULT_PUSHUP_GATE_CONFIG.returnFraction;
  private returnConfirmFramesNeeded = DEFAULT_PUSHUP_GATE_CONFIG.returnConfirmFrames;
  private enterThreshold = DEFAULT_PUSHUP_GATE_CONFIG.enterThreshold;
  private exitThreshold = DEFAULT_PUSHUP_GATE_CONFIG.exitThreshold;

  private lastDebug: PushupGateDebugSnapshot = {
    returnLatched: false,
    confirmFrames: 0,
    riseFraction: null,
    decision: 'idle',
  };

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
    this.lastDebug = {
      returnLatched: false,
      confirmFrames: 0,
      riseFraction: null,
      decision: 'idle',
    };
  }

  /** Hot-path knobs for the gate lab — does not clear armed geometry. */
  applyConfig(config: Partial<PushupGateConfig>): void {
    const next = normalizePushupGateConfig(config);
    this.returnFraction = next.returnFraction;
    this.returnConfirmFramesNeeded = next.returnConfirmFrames;
    this.enterThreshold = next.enterThreshold;
    this.exitThreshold = next.exitThreshold;
  }

  debugSnapshot(): PushupGateDebugSnapshot {
    return this.lastDebug;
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

    if (!isEntered && measure < this.exitThreshold && topEligible && shoulder != null) {
      const sampleY =
        shoulderY != null && previousShoulder != null
          ? Math.max(shoulderY, previousShoulder)
          : shoulder;
      this.recordTopSample(sampleY, nowMs);
    }

    if (!mayDecide) {
      this.setDebug('blocked', shoulder);
      return {
        feedMeasure: null,
        abandon: false,
        showGoAllTheWayDown: nowMs < this.shallowUntilMs,
      };
    }

    if (!isEntered) {
      if (measure > this.enterThreshold) {
        this.beginArmed(shoulder);
        this.shallowUntilMs = 0;
        this.setDebug('armed', shoulder);
        return {
          feedMeasure: measure,
          abandon: false,
          showGoAllTheWayDown: false,
        };
      }

      this.setDebug('idle', shoulder);
      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: nowMs < this.shallowUntilMs,
      };
    }

    this.expandBottom(shoulder);
    this.trackElbow(elbowAngleDegrees);
    this.updateReturnLatch(shoulder, elbowAngleDegrees);

    const geometry = this.armedGeometryOrAbandon(shoulder, bodyExtent, nowMs);
    if (geometry.kind === 'abandon') {
      this.setDebug('shallow', shoulder);
      return geometry.decision;
    }

    if (this.returnLatched) {
      this.setDebug('complete', shoulder);
      return this.feedLatchedExit();
    }

    if (measure >= this.exitThreshold) {
      this.exitBelowSinceMs = null;
      this.setDebug('armed', shoulder);
      return {
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: false,
      };
    }

    return this.decideExit(geometry.shoulder, nowMs);
  }

  private feedLatchedExit(): PushupReturnGateDecision {
    this.exitBelowSinceMs = null;
    return {
      feedMeasure: this.exitThreshold - 1e-3,
      abandon: false,
      showGoAllTheWayDown: false,
    };
  }

  private armedGeometryOrAbandon(
    shoulder: number | null,
    bodyExtent: number,
    nowMs: number,
  ):
    | { kind: 'ok'; topY: number; bottomY: number; shoulder: number }
    | { kind: 'abandon'; decision: PushupReturnGateDecision } {
    const topY = this.topY;
    const bottomY = this.bottomY;
    if (topY == null || bottomY == null || shoulder == null) {
      return { kind: 'abandon', decision: this.abandonShallow(nowMs) };
    }

    const drop = bottomY - topY;
    const minDrop = minShoulderDropForBody(bodyExtent);
    if (drop < minDrop) {
      return { kind: 'abandon', decision: this.abandonShallow(nowMs) };
    }

    return { kind: 'ok', topY, bottomY, shoulder };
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
    return rise + 1e-9 >= drop * this.returnFraction;
  }

  private riseFraction(shoulder: number | null): number | null {
    const topY = this.topY;
    const bottomY = this.bottomY;
    if (topY == null || bottomY == null || shoulder == null) {
      return null;
    }
    const drop = bottomY - topY;
    if (drop <= 1e-9) {
      return null;
    }
    return (bottomY - shoulder) / drop;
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
    if (this.returnConfirmFrames >= this.returnConfirmFramesNeeded) {
      this.returnLatched = true;
      this.exitBelowSinceMs = null;
    }
  }

  private decideExit(shoulder: number, nowMs: number): PushupReturnGateDecision {
    if (this.exitBelowSinceMs == null) {
      this.exitBelowSinceMs = nowMs;
    }
    if (nowMs - this.exitBelowSinceMs >= PUSHUP_RETURN_STALL_MS) {
      this.setDebug('stall', shoulder);
      return this.abandonStalled(shoulder, nowMs);
    }

    this.setDebug('waitingReturn', shoulder);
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

  private setDebug(decision: PushupGateDebugDecision, shoulder: number | null): void {
    this.lastDebug = {
      returnLatched: this.returnLatched,
      confirmFrames: this.returnConfirmFrames,
      riseFraction: this.riseFraction(shoulder),
      decision,
    };
  }
}
