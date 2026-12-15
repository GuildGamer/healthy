import { describe, expect, it } from 'vitest';
import { greaterBestSet, maxMeasuredSessionAmount } from './best-set.js';

describe('maxMeasuredSessionAmount', () => {
  it('returns null when every session is empty', () => {
    expect(maxMeasuredSessionAmount('pushups', [{ count: null, durationSeconds: null }])).toBeNull();
  });

  it('takes the max rep count for a pose metric', () => {
    expect(
      maxMeasuredSessionAmount('pushups', [
        { count: 12, durationSeconds: 30 },
        { count: 40, durationSeconds: 90 },
        { count: 25, durationSeconds: 45 },
      ]),
    ).toBe(40);
  });

  it('uses held seconds for plank', () => {
    expect(
      maxMeasuredSessionAmount('plank', [
        { count: 5, durationSeconds: 90 },
        { count: 120, durationSeconds: 60 },
      ]),
    ).toBe(90);
  });

  it('uses walked minutes from duration for walk', () => {
    expect(
      maxMeasuredSessionAmount('walk', [
        { count: 999, durationSeconds: 600 },
        { count: 999, durationSeconds: 1_200 },
      ]),
    ).toBe(20);
  });
});

describe('greaterBestSet', () => {
  it('returns the higher non-null value', () => {
    expect(greaterBestSet(10, 25)).toBe(25);
    expect(greaterBestSet(30, null)).toBe(30);
    expect(greaterBestSet(null, null)).toBeNull();
  });
});