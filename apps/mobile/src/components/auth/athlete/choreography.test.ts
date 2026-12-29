import { ABSORB, poseAt, SET_SECONDS, TOUCH_DOWN } from './choreography';
import { kneeBend, POSE_FLOATS, solvePose } from './skeleton';

const numbersIn = (seconds: number) => Object.values(poseAt(seconds)).flat();

describe('the set', () => {
  it('ends in the pose it starts in, so it repeats without a jump', () => {
    const start = numbersIn(0);
    numbersIn(SET_SECONDS - 1e-6).forEach((value, index) => {
      expect(value).toBeCloseTo(start[index] ?? NaN, 4);
    });
  });

  it('keeps every bone finite all the way through', () => {
    const bones = new Float32Array(POSE_FLOATS);
    for (let seconds = 0; seconds < SET_SECONDS; seconds += 0.05) {
      solvePose(poseAt(seconds), bones);
      expect(bones.every(Number.isFinite)).toBe(true);
    }
  });

  it('keeps hands planted through both push-ups', () => {
    const planted = poseAt(3.95).wrist;
    for (let seconds = 3.95; seconds < 5.8; seconds += 0.05) {
      poseAt(seconds).wrist.forEach((value, axis) => {
        expect(value).toBeCloseTo(planted[axis] ?? NaN, 5);
      });
    }
  });

  it('lands softly: knees already bent on contact, deeper as he absorbs it', () => {
    expect(kneeBend(TOUCH_DOWN)).toBeGreaterThan(30);
    expect(kneeBend(ABSORB)).toBeGreaterThan(80);
    expect(kneeBend(ABSORB)).toBeLessThan(110);
  });
});
