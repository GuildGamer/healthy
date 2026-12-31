import { frontFloorFraming } from './front-floor-framing';
import {
  createFrontSitUpMeasure,
  tickFrontSitUpMeasure,
} from './front-situp-measure';
import type { PoseFrame, PosePoint } from './landmarks';
import { QuickPoseThresholdCounter } from './quickpose-threshold-counter';
import { syntheticFrontSitUpFrame } from './synthetic-front-situp';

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

describe('tickFrontSitUpMeasure', () => {
  it('rises from lying to a seated top and returns', () => {
    const state = createFrontSitUpMeasure();
    expect(tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(0, 0))).toBe(0);

    const top = tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(40, 1));
    expect(top).not.toBeNull();
    expect(top!).toBeGreaterThan(0.8);

    const down = tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(80, 0));
    expect(down).not.toBeNull();
    expect(down!).toBeLessThan(0.3);
  });

  it('counts a rise-and-return through the shared thresholds', () => {
    const state = createFrontSitUpMeasure();
    const counter = new QuickPoseThresholdCounter();
    const lying = tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(0, 0));
    counter.count(lying ?? 0, 0);
    const top = tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(300, 1));
    counter.count(top ?? 0, 300);
    const back = tickFrontSitUpMeasure(state, syntheticFrontSitUpFrame(600, 0));
    const result = counter.count(back ?? 0, 600);
    expect(result.count).toBe(1);
  });

  it('does not count a standing person', () => {
    const state = createFrontSitUpMeasure();
    expect(tickFrontSitUpMeasure(state, standingFrame())).toBe(0);
  });

  it('fails closed when landmarks are missing', () => {
    const state = createFrontSitUpMeasure();
    expect(tickFrontSitUpMeasure(state, null)).toBeNull();
  });

  it('frames a sit-up without ankles', () => {
    const frame = syntheticFrontSitUpFrame(0, 0);
    expect(frame.points.leftAnkle).toBeUndefined();
    expect(frontFloorFraming(frame).bodyInFrame).toBe(true);
  });
});
