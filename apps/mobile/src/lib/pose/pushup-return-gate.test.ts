import { PUSHUP_DOWN_ANGLE_DEG, PUSHUP_UP_ANGLE_DEG } from './pushup-form';
import {
  PUSHUP_GO_ALL_THE_WAY_DOWN,
  PUSHUP_RETURN_STALL_MS,
  PUSHUP_SHALLOW_PROMPT_MS,
  PushupReturnGate,
  minShoulderDropForBody,
} from './pushup-return-gate';
import {
  QUICKPOSE_MIN_REP_INTERVAL_MS,
  QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
  QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
  QuickPoseThresholdCounter,
} from './quickpose-threshold-counter';

const BODY = 0.4;
/** Plank top — smaller y is higher in the frame. */
const TOP_Y = 0.3;
/** Deep bottom that clears min drop for BODY (0.032). */
const BOTTOM_Y = 0.38;

type DriveInput = {
  measure: number;
  shoulderY: number | null;
  nowMs: number;
  mayDecide?: boolean;
  topEligible?: boolean;
  elbowAngleDegrees?: number | null;
  bodyExtent?: number;
};

function fillTopWindow(gate: PushupReturnGate, nowMs: number, topY = TOP_Y): number {
  let t = nowMs;
  gate.tick({
    measure: 0.1,
    shoulderY: topY,
    bodyExtent: BODY,
    nowMs: t,
    isEntered: false,
    mayDecide: true,
    topEligible: true,
    elbowAngleDegrees: null,
  });
  t += 40;
  gate.tick({
    measure: 0.1,
    shoulderY: topY,
    bodyExtent: BODY,
    nowMs: t,
    isEntered: false,
    mayDecide: true,
    topEligible: true,
    elbowAngleDegrees: null,
  });
  return t;
}

function drive(
  gate: PushupReturnGate,
  counter: QuickPoseThresholdCounter,
  input: DriveInput,
) {
  const decision = gate.tick({
    measure: input.measure,
    shoulderY: input.shoulderY,
    bodyExtent: input.bodyExtent ?? BODY,
    nowMs: input.nowMs,
    isEntered: counter.isEntered,
    mayDecide: input.mayDecide ?? true,
    topEligible: input.topEligible ?? true,
    elbowAngleDegrees: input.elbowAngleDegrees ?? null,
  });
  if (decision.abandon) {
    counter.abandon();
  } else if (decision.feedMeasure != null) {
    counter.count(decision.feedMeasure, input.nowMs);
  }
  return decision;
}

function completeRep(
  gate: PushupReturnGate,
  counter: QuickPoseThresholdCounter,
  startMs: number,
  options: {
    topY?: number;
    bottomY?: number;
    elbowDown?: number | null;
    elbowUp?: number | null;
  } = {},
): number {
  const topY = options.topY ?? TOP_Y;
  const bottomY = options.bottomY ?? BOTTOM_Y;
  const returnY = bottomY - 0.8 * (bottomY - topY);
  let t = startMs;

  t += 40;
  drive(gate, counter, {
    measure: 0.8,
    shoulderY: topY + 0.02,
    nowMs: t,
    elbowAngleDegrees: options.elbowDown ?? null,
  });
  t += 40;
  drive(gate, counter, {
    measure: 0.95,
    shoulderY: bottomY,
    nowMs: t,
    elbowAngleDegrees: options.elbowDown ?? null,
  });
  t += 40;
  drive(gate, counter, {
    measure: 0.2,
    shoulderY: returnY,
    nowMs: t,
    elbowAngleDegrees: options.elbowUp ?? null,
  });
  t += 40;
  drive(gate, counter, {
    measure: 0.2,
    shoulderY: returnY,
    nowMs: t,
    elbowAngleDegrees: options.elbowUp ?? null,
  });
  return t;
}

describe('minShoulderDropForBody', () => {
  it('scales with body extent inside the floor and ceiling', () => {
    expect(minShoulderDropForBody(0.1)).toBe(0.02);
    expect(minShoulderDropForBody(0.4)).toBeCloseTo(0.032);
    expect(minShoulderDropForBody(1)).toBe(0.055);
  });
});

describe('PushupReturnGate with threshold counter', () => {
  it('does not count when the score exits while the shoulders stay low', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 50;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.01, nowMs: t });
    expect(counter.isEntered).toBe(true);

    t += 50;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    t += 50;
    const bounced = drive(gate, counter, {
      measure: 0.2,
      shoulderY: BOTTOM_Y - 0.01,
      nowMs: t,
    });
    expect(bounced.feedMeasure).toBeNull();
    expect(bounced.abandon).toBe(false);
    expect(counter.isEntered).toBe(true);
    expect(counter.countValue).toBe(0);
  });

  it('counts once after several bottom bounces then a confirmed return', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    for (let i = 0; i < 3; i += 1) {
      t += 40;
      drive(gate, counter, { measure: 0.2, shoulderY: BOTTOM_Y - 0.02, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.9, shoulderY: BOTTOM_Y, nowMs: t });
    }
    expect(counter.countValue).toBe(0);
    expect(counter.isEntered).toBe(true);

    const returnY = BOTTOM_Y - 0.75 * (BOTTOM_Y - TOP_Y);
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });

    expect(counter.countValue).toBe(1);
    expect(counter.isEntered).toBe(false);
  });

  it('abandons a top pump with almost no shoulder travel and shows the shallow line', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 40;
    drive(gate, counter, { measure: 0.75, shoulderY: TOP_Y + 0.005, nowMs: t });
    expect(counter.isEntered).toBe(true);

    t += 40;
    const decision = drive(gate, counter, {
      measure: 0.2,
      shoulderY: TOP_Y + 0.008,
      nowMs: t,
    });

    expect(decision.abandon).toBe(true);
    expect(decision.showGoAllTheWayDown).toBe(true);
    expect(decision.feedMeasure).toBeNull();
    expect(counter.isEntered).toBe(false);
    expect(counter.countValue).toBe(0);
    expect(PUSHUP_GO_ALL_THE_WAY_DOWN).toBe('Go all the way down.');

    t += PUSHUP_SHALLOW_PROMPT_MS - 50;
    const stillShowing = gate.tick({
      measure: 0.1,
      shoulderY: TOP_Y,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: true,
      topEligible: true,
      elbowAngleDegrees: null,
    });
    expect(stillShowing.showGoAllTheWayDown).toBe(true);
  });

  it('refuses a 60 percent return and accepts a 75 percent return', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const drop = BOTTOM_Y - TOP_Y;

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    const sixty = BOTTOM_Y - 0.6 * drop;
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: sixty, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: sixty, nowMs: t });
    expect(counter.countValue).toBe(0);
    expect(counter.isEntered).toBe(true);

    const seventyFive = BOTTOM_Y - 0.75 * drop;
    t += 40;
    drive(gate, counter, { measure: 0.85, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: seventyFive, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: seventyFive, nowMs: t });
    expect(counter.countValue).toBe(1);
  });

  it('still enforces the min rep interval across two qualifying returns', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
      minIntervalMs: QUICKPOSE_MIN_REP_INTERVAL_MS,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    const completeOne = () => {
      t += 40;
      drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    };

    completeOne();
    expect(counter.countValue).toBe(1);

    // Re-arm and exit well inside the 280 ms gap — stays armed, no second count.
    t += 10;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 10;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    t += 10;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    t += 10;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);
    expect(counter.isEntered).toBe(true);

    t += QUICKPOSE_MIN_REP_INTERVAL_MS;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(2);
  });

  it('holds shoulder state across a one-frame hole without finishing or wiping a return', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    const firstReturn = drive(gate, counter, {
      measure: 0.2,
      shoulderY: returnY,
      nowMs: t,
    });
    expect(firstReturn.feedMeasure).toBeNull();
    expect(counter.countValue).toBe(0);

    // Missing landmarks for one frame — hold the last shoulder and finish.
    t += 40;
    const hole = drive(gate, counter, { measure: 0.2, shoulderY: null, nowMs: t });
    expect(hole.abandon).toBe(false);
    expect(counter.countValue).toBe(1);
  });

  it('does not let a low score at the bottom move the saved top', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    // Score flickers under exit while shoulders are still deep — top must stay.
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: BOTTOM_Y - 0.01, nowMs: t });
    expect(counter.isEntered).toBe(true);

    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);
    t += 40;
    drive(gate, counter, { measure: 0.9, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);
  });

  it('learns the plank top when topEligible even if mayDecide is false', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });

    let t = 1_000;
    gate.tick({
      measure: 0.1,
      shoulderY: TOP_Y,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: false,
      topEligible: true,
      elbowAngleDegrees: null,
    });
    t += 40;
    gate.tick({
      measure: 0.1,
      shoulderY: TOP_Y,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: false,
      topEligible: true,
      elbowAngleDegrees: null,
    });

    t = completeRep(gate, counter, t);
    expect(counter.countValue).toBe(1);
  });

  it('ignores standing and kneeling frames before the set', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });

    let t = 1_000;
    // Standing / kneeling — taller in the frame (smaller y) must not poison the top.
    gate.tick({
      measure: 0.1,
      shoulderY: 0.12,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: true,
      topEligible: false,
      elbowAngleDegrees: null,
    });
    t += 40;
    gate.tick({
      measure: 0.1,
      shoulderY: 0.12,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: true,
      topEligible: false,
      elbowAngleDegrees: null,
    });

    t = fillTopWindow(gate, t + 40);
    t = completeRep(gate, counter, t);
    expect(counter.countValue).toBe(1);
  });

  it('counts after a mid-set rest on the knees', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    t = completeRep(gate, counter, t);
    expect(counter.countValue).toBe(1);

    // Kneeling rest — not eligible for the top window.
    t += 40;
    gate.tick({
      measure: 0.1,
      shoulderY: 0.18,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: true,
      topEligible: false,
      elbowAngleDegrees: null,
    });
    t += 200;
    gate.tick({
      measure: 0.1,
      shoulderY: 0.18,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: true,
      topEligible: false,
      elbowAngleDegrees: null,
    });

    t = fillTopWindow(gate, t + 40);
    t = completeRep(gate, counter, t);
    expect(counter.countValue).toBe(2);
  });

  it('counts five continuous fast reps without waiting for a low exit score', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
      minIntervalMs: QUICKPOSE_MIN_REP_INTERVAL_MS,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    for (let rep = 0; rep < 5; rep += 1) {
      t += 40;
      drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
      // Return while QuickPose score is still high — no low-score pause.
      t += 40;
      drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });

      // Min-interval may defer the increment; keep feeding the latched exit.
      while (counter.countValue < rep + 1) {
        t += 40;
        drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
        expect(t).toBeLessThan(1_000 + 5_000);
      }
      expect(counter.countValue).toBe(rep + 1);
    }
  });

  it('counts on the latch frame while the live score is still above exit', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(0);

    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);
    expect(counter.isEntered).toBe(false);
  });

  it('applyConfig preserves count and can require more confirm frames', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    expect(counter.isEntered).toBe(true);

    gate.applyConfig({ returnConfirmFrames: 4 });
    counter.applyThresholds({ minIntervalMs: QUICKPOSE_MIN_REP_INTERVAL_MS });
    expect(counter.countValue).toBe(0);
    expect(counter.isEntered).toBe(true);

    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(0);

    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.55, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);
  });

  it('still counts when a low exit score never arrives after the return latches', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.6, shoulderY: returnY, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.6, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);

    // Score stays above exit for several more frames — must not undo the count.
    for (let i = 0; i < 5; i += 1) {
      t += 40;
      drive(gate, counter, { measure: 0.6, shoulderY: returnY, nowMs: t });
      expect(counter.countValue).toBe(1);
      expect(counter.isEntered).toBe(false);
    }
  });

  it('abandons a stalled return after one second without counting', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    // Partial rise — never latches.
    const partial = BOTTOM_Y - 0.4 * (BOTTOM_Y - TOP_Y);
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: partial, nowMs: t });
    expect(counter.isEntered).toBe(true);

    t += PUSHUP_RETURN_STALL_MS;
    const stalled = drive(gate, counter, { measure: 0.2, shoulderY: partial, nowMs: t });
    expect(stalled.abandon).toBe(true);
    expect(stalled.showGoAllTheWayDown).toBe(false);
    expect(counter.isEntered).toBe(false);
    expect(counter.countValue).toBe(0);

    // Next valid rep still counts.
    t = fillTopWindow(gate, t + 40);
    t = completeRep(gate, counter, t);
    expect(counter.countValue).toBe(1);
  });

  it('rejects bottom pumps after a stall', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    const partial = BOTTOM_Y - 0.4 * (BOTTOM_Y - TOP_Y);
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: partial, nowMs: t });
    t += PUSHUP_RETURN_STALL_MS;
    drive(gate, counter, { measure: 0.2, shoulderY: partial, nowMs: t });
    expect(counter.isEntered).toBe(false);

    // Window refills at bottom height — next pump is shallow vs that top.
    t += 40;
    drive(gate, counter, { measure: 0.1, shoulderY: BOTTOM_Y - 0.01, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.1, shoulderY: BOTTOM_Y - 0.01, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    const pump = drive(gate, counter, {
      measure: 0.2,
      shoulderY: BOTTOM_Y - 0.005,
      nowMs: t,
    });
    expect(pump.abandon).toBe(true);
    expect(counter.countValue).toBe(0);
  });

  it('requires lockout after a side-view deep bend', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, {
      measure: 0.8,
      shoulderY: TOP_Y + 0.02,
      nowMs: t,
      elbowAngleDegrees: PUSHUP_DOWN_ANGLE_DEG,
    });
    t += 40;
    drive(gate, counter, {
      measure: 0.95,
      shoulderY: BOTTOM_Y,
      nowMs: t,
      elbowAngleDegrees: PUSHUP_DOWN_ANGLE_DEG - 5,
    });

    // Shoulders returned but elbows only to 140° — must not latch.
    t += 40;
    drive(gate, counter, {
      measure: 0.2,
      shoulderY: returnY,
      nowMs: t,
      elbowAngleDegrees: 140,
    });
    t += 40;
    drive(gate, counter, {
      measure: 0.2,
      shoulderY: returnY,
      nowMs: t,
      elbowAngleDegrees: 140,
    });
    expect(counter.countValue).toBe(0);
    expect(counter.isEntered).toBe(true);

    // Reach lockout — counts.
    t += 40;
    drive(gate, counter, {
      measure: 0.2,
      shoulderY: returnY,
      nowMs: t,
      elbowAngleDegrees: PUSHUP_UP_ANGLE_DEG + 5,
    });
    t += 40;
    drive(gate, counter, {
      measure: 0.2,
      shoulderY: returnY,
      nowMs: t,
      elbowAngleDegrees: PUSHUP_UP_ANGLE_DEG + 5,
    });
    expect(counter.countValue).toBe(1);
  });

  it('skips lockout when the elbow never bends deep (front view)', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = fillTopWindow(gate, 1_000);

    // Front-on 2D angles sit mid-range and never hit the down threshold.
    t = completeRep(gate, counter, t, {
      elbowDown: 120,
      elbowUp: 125,
    });
    expect(counter.countValue).toBe(1);
  });
});

describe('QuickPoseThresholdCounter.abandon', () => {
  it('clears the armed flag without incrementing', () => {
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    counter.count(0.8);
    expect(counter.isEntered).toBe(true);
    counter.abandon();
    expect(counter.isEntered).toBe(false);
    expect(counter.countValue).toBe(0);
  });
});
