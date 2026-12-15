import {
  SPLASH_BEAT_MS,
  SPLASH_BURST_SCALE,
  SPLASH_CROUCH_SCALE,
  SPLASH_MARK_SCALE,
  SPLASH_SWEEP,
} from './constants/splash-intro';
import {
  burstDelay,
  burstPose,
  burstTiming,
  sampleCurve,
  strikeScale,
  strikeTiming,
  sweepFront,
  wordmarkPose,
} from './splash-strike-curves';

const STRIKE = strikeTiming();
const BURST = burstTiming();
const HALF_BEAT = SPLASH_BEAT_MS / 2;

describe('strike timing', () => {
  it('starts the bolt almost at once, so the whole b is barely seen', () => {
    expect(STRIKE.slashStart).toBeLessThan(40);
  });

  it('lands the bolt well before the half-beat, with the wordmark just after', () => {
    expect(STRIKE.impact).toBeLessThan(HALF_BEAT);
    expect(STRIKE.impact).toBeGreaterThan(STRIKE.slashStart);
    expect(STRIKE.wordStart).toBeGreaterThan(STRIKE.impact);
    expect(STRIKE.wordStart).toBeLessThan(SPLASH_BEAT_MS);
  });
});

describe('strikeScale', () => {
  it('crouches while the bolt winds up', () => {
    expect(strikeScale(0)).toEqual({ x: 1, y: 1 });
    expect(strikeScale(STRIKE.slashStart).x).toBeCloseTo(SPLASH_CROUCH_SCALE);
  });

  it('stretches wide and squashes on the hit, then settles back to rest', () => {
    const hit = strikeScale(STRIKE.impact);
    expect(hit.x).toBeGreaterThan(1);
    expect(hit.y).toBeLessThan(1);
    expect(strikeScale(STRIKE.introEnd)).toEqual({ x: 1, y: 1 });
  });
});

describe('sweepFront', () => {
  it('travels from the zigzag foot to past the tip, only while slashing', () => {
    expect(sweepFront(0)).toBeCloseTo(SPLASH_MARK_SCALE * SPLASH_SWEEP.start);
    expect(sweepFront(STRIKE.slashStart)).toBeCloseTo(SPLASH_MARK_SCALE * SPLASH_SWEEP.start);
    expect(sweepFront(STRIKE.impact)).toBeCloseTo(
      SPLASH_MARK_SCALE * (SPLASH_SWEEP.start + SPLASH_SWEEP.length),
    );
  });

  it('speeds up into the hit', () => {
    const quarter = (STRIKE.impact - STRIKE.slashStart) / 4;
    const early = sweepFront(STRIKE.slashStart + quarter) - sweepFront(STRIKE.slashStart);
    const late = sweepFront(STRIKE.impact) - sweepFront(STRIKE.impact - quarter);
    expect(late).toBeGreaterThan(early * 3);
  });
});

describe('wordmarkPose', () => {
  it('stays hidden until the beat, then rests in place', () => {
    expect(wordmarkPose(STRIKE.wordStart).opacity).toBe(0);
    expect(wordmarkPose(STRIKE.introEnd)).toEqual({ opacity: 1, offsetY: 0 });
  });
});

describe('burstPose', () => {
  it('starts at rest and ends with the tile grown past the screen and gone', () => {
    expect(burstPose(0)).toEqual({ scale: 1, tileOpacity: 1, markOpacity: 1, wordOpacity: 1 });
    const end = burstPose(BURST.done);
    expect(end.scale).toBeCloseTo(SPLASH_BURST_SCALE * 0.9);
    expect(end.tileOpacity).toBe(0);
    expect(end.markOpacity).toBe(0);
    expect(end.wordOpacity).toBe(0);
  });

  it('crouches before it grows', () => {
    expect(burstPose(BURST.growStart).scale).toBeLessThan(1);
  });
});

describe('burstDelay', () => {
  it('waits for the strike to land when launch is ready early', () => {
    expect(burstDelay(0)).toBeCloseTo(4 * HALF_BEAT);
  });

  it('snaps to the next half-beat when launch is ready late', () => {
    const elapsed = 5 * HALF_BEAT + 10;
    expect(elapsed + burstDelay(elapsed)).toBeCloseTo(6 * HALF_BEAT);
  });

  it('bursts at once when ready exactly on the grid', () => {
    expect(burstDelay(6 * HALF_BEAT)).toBeCloseTo(0);
  });
});

describe('sampleCurve', () => {
  it('covers the whole duration with strictly increasing input', () => {
    const { inputRange } = sampleCurve((time) => time, 100, [50]);

    expect(inputRange[0]).toBe(0);
    expect(inputRange[inputRange.length - 1]).toBe(100);
    inputRange.slice(1).forEach((time, index) => {
      expect(time).toBeGreaterThan(inputRange[index] ?? Number.NEGATIVE_INFINITY);
    });
  });

  it('keeps a jump to a single step', () => {
    const step = (time: number) => (time < 50 ? 0 : 1);
    const { inputRange, outputRange } = sampleCurve(step, 100, [50]);
    const jumpAt = inputRange.indexOf(50);

    expect(outputRange[jumpAt - 1]).toBe(0);
    expect(outputRange[jumpAt]).toBe(1);
    expect(50 - (inputRange[jumpAt - 1] ?? 0)).toBeLessThan(0.1);
  });
});
