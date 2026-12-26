import { BADGE_PROGRESS_CAP, BADGE_PROGRESS_PERIMETER } from './badge-svg';
import { drawnRimShare, rimDash, rimPointAt } from './badge-rim';

describe('drawnRimShare', () => {
  it('caps the next metal short of a full ring', () => {
    expect(drawnRimShare(1)).toBe(BADGE_PROGRESS_CAP);
    expect(drawnRimShare(0.4)).toBe(0.4);
    expect(drawnRimShare(0)).toBe(0);
  });
});

describe('rimDash', () => {
  it('measures the dash from the real hexagon perimeter', () => {
    const dash = rimDash(0.5);

    expect(BADGE_PROGRESS_PERIMETER).toBe(6 * 41.9);
    expect(dash.visible).toBeCloseTo(0.5 * BADGE_PROGRESS_PERIMETER);
    expect(dash.visible + dash.gap).toBeCloseTo(BADGE_PROGRESS_PERIMETER);
  });
});

describe('rimPointAt', () => {
  it('starts at the top corner and walks clockwise', () => {
    const start = rimPointAt(0);
    const quarter = rimPointAt(0.25);

    expect(start.x).toBeCloseTo(50);
    expect(start.y).toBeCloseTo(50 - 41.9);
    expect(quarter.x).toBeGreaterThan(50);
  });
});
