import { createHoldTimer, tickHoldTimer } from './quickpose-hold-timer';
import { frontFloorFraming } from './front-floor-framing';
import {
  createFrontPlankMeasure,
  FRONT_PLANK_HOLD_MEASURE,
  FRONT_PLANK_MOVING_MEASURE,
  tickFrontPlankMeasure,
} from './front-plank-measure';
import type { PoseFrame, PosePoint } from './landmarks';
import {
  syntheticFrontPlankFrame,
  syntheticFrontPlankMovedFrame,
} from './synthetic-front-plank';

function point(x: number, y: number, score = 0.95): PosePoint {
  return { x, y, score };
}

function standingFrame(): PoseFrame {
  return {
    timestampMs: 0,
    points: {
      nose: point(0.5, 0.12),
      leftShoulder: point(0.4, 0.22),
      rightShoulder: point(0.6, 0.22),
      leftHip: point(0.44, 0.78),
      rightHip: point(0.56, 0.78),
    },
  };
}

describe('frontFloorFraming', () => {
  it('accepts a front plank when ankles are missing', () => {
    const frame = syntheticFrontPlankFrame(0);
    expect(frame.points.leftAnkle).toBeUndefined();
    expect(frontFloorFraming(frame)).toEqual({ bodyInFrame: true, tooClose: false });
  });

  it('fails closed without a frame', () => {
    expect(frontFloorFraming(null)).toEqual({ bodyInFrame: false, tooClose: false });
  });
});

describe('tickFrontPlankMeasure', () => {
  it('scores a still front plank high enough to hold', () => {
    const state = createFrontPlankMeasure();
    expect(tickFrontPlankMeasure(state, syntheticFrontPlankFrame(0))).toBe(
      FRONT_PLANK_HOLD_MEASURE,
    );
    expect(tickFrontPlankMeasure(state, syntheticFrontPlankFrame(40))).toBe(
      FRONT_PLANK_HOLD_MEASURE,
    );
  });

  it('drops below the hold exit when the body moves', () => {
    const state = createFrontPlankMeasure();
    tickFrontPlankMeasure(state, syntheticFrontPlankFrame(0));
    expect(tickFrontPlankMeasure(state, syntheticFrontPlankMovedFrame(40))).toBe(
      FRONT_PLANK_MOVING_MEASURE,
    );
    expect(FRONT_PLANK_MOVING_MEASURE).toBeLessThan(0.35);
  });

  it('does not hold a standing person', () => {
    const state = createFrontPlankMeasure();
    expect(tickFrontPlankMeasure(state, standingFrame())).toBe(0);
  });

  it('fails closed when landmarks are missing', () => {
    const state = createFrontPlankMeasure();
    expect(tickFrontPlankMeasure(state, null)).toBeNull();
  });

  it('lets the hold timer accrue on a still front plank', () => {
    const measureState = createFrontPlankMeasure();
    let hold = createHoldTimer();
    const first = tickFrontPlankMeasure(measureState, syntheticFrontPlankFrame(0));
    hold = tickHoldTimer(hold, {
      measure: first,
      bodyInFrame: frontFloorFraming(syntheticFrontPlankFrame(0)).bodyInFrame,
      stanceOk: true,
      deltaSeconds: 0.4,
    });
    const second = tickFrontPlankMeasure(measureState, syntheticFrontPlankFrame(40));
    hold = tickHoldTimer(hold, {
      measure: second,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 0.7,
    });
    expect(hold.seconds).toBe(1);
    expect(hold.isHolding).toBe(true);
  });
});
