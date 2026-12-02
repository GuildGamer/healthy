import {
  PUSHUP_GO_ALL_THE_WAY_DOWN,
  PUSHUP_RETURN_HOLD_MS,
  PUSHUP_SHALLOW_PROMPT_MS,
  PUSHUP_TOP_STILL_MS,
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

function learnTop(gate: PushupReturnGate, nowMs: number, topY = TOP_Y): number {
  let t = nowMs;
  gate.tick({
    measure: 0.1,
    shoulderY: topY,
    bodyExtent: BODY,
    nowMs: t,
    isEntered: false,
    mayDecide: true,
  });
  t += PUSHUP_TOP_STILL_MS + 10;
  gate.tick({
    measure: 0.1,
    shoulderY: topY,
    bodyExtent: BODY,
    nowMs: t,
    isEntered: false,
    mayDecide: true,
  });
  return t;
}

function drive(
  gate: PushupReturnGate,
  counter: QuickPoseThresholdCounter,
  input: {
    measure: number;
    shoulderY: number | null;
    nowMs: number;
    mayDecide?: boolean;
    bodyExtent?: number;
  },
) {
  const decision = gate.tick({
    measure: input.measure,
    shoulderY: input.shoulderY,
    bodyExtent: input.bodyExtent ?? BODY,
    nowMs: input.nowMs,
    isEntered: counter.isEntered,
    mayDecide: input.mayDecide ?? true,
  });
  if (decision.abandon) {
    counter.abandon();
  } else if (decision.feedMeasure != null) {
    counter.count(decision.feedMeasure, input.nowMs);
  }
  return decision;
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
    let t = learnTop(gate, 1_000);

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

  it('counts once after several bottom bounces then a held return', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = learnTop(gate, 1_000);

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
    t += PUSHUP_RETURN_HOLD_MS + 10;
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
    let t = learnTop(gate, 1_000);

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
    });
    expect(stillShowing.showGoAllTheWayDown).toBe(true);
  });

  it('refuses a 60 percent return and accepts a 75 percent return', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = learnTop(gate, 1_000);
    const drop = BOTTOM_Y - TOP_Y;

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });

    const sixty = BOTTOM_Y - 0.6 * drop;
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: sixty, nowMs: t });
    t += PUSHUP_RETURN_HOLD_MS + 20;
    drive(gate, counter, { measure: 0.2, shoulderY: sixty, nowMs: t });
    expect(counter.countValue).toBe(0);
    expect(counter.isEntered).toBe(true);

    const seventyFive = BOTTOM_Y - 0.75 * drop;
    t += 40;
    drive(gate, counter, { measure: 0.85, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: seventyFive, nowMs: t });
    t += PUSHUP_RETURN_HOLD_MS + 20;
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
    let t = learnTop(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    const completeOne = () => {
      t += 40;
      drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
      t += 40;
      drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
      t += PUSHUP_RETURN_HOLD_MS + 10;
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
    t += PUSHUP_RETURN_HOLD_MS + 10;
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
    let t = learnTop(gate, 1_000);
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });

    t += 40;
    const hole = drive(gate, counter, { measure: 0.2, shoulderY: null, nowMs: t });
    expect(hole.abandon).toBe(false);
    expect(hole.feedMeasure).toBeNull();
    expect(counter.isEntered).toBe(true);
    expect(counter.countValue).toBe(0);

    t += PUSHUP_RETURN_HOLD_MS;
    drive(gate, counter, { measure: 0.2, shoulderY: null, nowMs: t });
    expect(counter.countValue).toBe(1);
  });

  it('does not let a low score at the bottom move the saved top', () => {
    const gate = new PushupReturnGate();
    const counter = new QuickPoseThresholdCounter({
      enterThreshold: QUICKPOSE_PUSHUP_ENTER_THRESHOLD,
      exitThreshold: QUICKPOSE_PUSHUP_EXIT_THRESHOLD,
    });
    let t = learnTop(gate, 1_000);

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
    t += PUSHUP_RETURN_HOLD_MS + 10;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    expect(counter.countValue).toBe(1);
  });

  it('learns the plank top even when mayDecide is false', () => {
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
    });
    t += PUSHUP_TOP_STILL_MS + 10;
    gate.tick({
      measure: 0.1,
      shoulderY: TOP_Y,
      bodyExtent: BODY,
      nowMs: t,
      isEntered: false,
      mayDecide: false,
    });

    t += 40;
    drive(gate, counter, { measure: 0.8, shoulderY: TOP_Y + 0.02, nowMs: t });
    t += 40;
    drive(gate, counter, { measure: 0.95, shoulderY: BOTTOM_Y, nowMs: t });
    const returnY = BOTTOM_Y - 0.8 * (BOTTOM_Y - TOP_Y);
    t += 40;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
    t += PUSHUP_RETURN_HOLD_MS + 10;
    drive(gate, counter, { measure: 0.2, shoulderY: returnY, nowMs: t });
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
