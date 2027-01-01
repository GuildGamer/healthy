import { describe, expect, it } from 'vitest';
import {
  isSensorWorkSource,
  isWorkoutMetric,
  measuredWorkAmount,
  workPointsFor,
} from './workout-points.js';

describe('workPointsFor', () => {
  it('prices a counted set from its reps', () => {
    expect(
      workPointsFor({
        metric: 'pushups',
        source: 'in_app_pose',
        count: 5,
        durationSeconds: 20,
      }),
    ).toBe(150);
  });

  it('prices a walk from whole minutes', () => {
    expect(
      workPointsFor({
        metric: 'walk',
        source: 'in_app_gps',
        durationSeconds: 640,
      }),
    ).toBe(150);
    expect(
      measuredWorkAmount({ metric: 'walk', durationSeconds: 59 }),
    ).toBe(0);
  });

  it('pays nothing for a hand-confirmed walk or a non-workout metric', () => {
    expect(
      workPointsFor({
        metric: 'walk',
        source: 'manual',
        durationSeconds: 600,
      }),
    ).toBe(0);
    expect(isWorkoutMetric('steps')).toBe(false);
    expect(isSensorWorkSource('manual')).toBe(false);
    expect(isSensorWorkSource('in_app_walk')).toBe(true);
  });
});
