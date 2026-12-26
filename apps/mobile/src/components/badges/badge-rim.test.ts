import {
  drawnRimShare,
  RIM_EDGE_OUTLINE,
  RIM_LIP_OUTLINE,
  RIM_OUTLINE,
  rimAngle,
  rimFlashPoint,
  rimHighlightPath,
  rimSlicePath,
} from './badge-rim';
import { BADGE_PROGRESS_CAP } from './badge-svg';

/** The x and y of every point in a path, in order. */
function pointsOf(path: string): Array<{ x: number; y: number }> {
  return [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((match) => ({
    x: Number(match[1]),
    y: Number(match[2]),
  }));
}

describe('drawnRimShare', () => {
  it('caps the next metal short of a full ring', () => {
    expect(drawnRimShare(1)).toBe(BADGE_PROGRESS_CAP);
    expect(drawnRimShare(0.4)).toBe(0.4);
    expect(drawnRimShare(0)).toBe(0);
  });

  it('turns the share into degrees round the badge', () => {
    expect(rimAngle(0.5)).toBe(180);
    expect(rimAngle(-1)).toBe(0);
  });
});

describe('the outlines', () => {
  it.each([
    ['rim', RIM_OUTLINE],
    ['deep edge', RIM_EDGE_OUTLINE],
    ['lip', RIM_LIP_OUTLINE],
  ])('walks the %s once, clockwise from the top', (_name, outline) => {
    const angles = outline.map((point) => point.angle);

    expect(angles[0]).toBe(0);
    expect(angles.at(-1)).toBe(360);
    expect(angles).toEqual([...angles].sort((a, b) => a - b));
  });

  it('matches the rim drawn in badge-svg', () => {
    expect(RIM_OUTLINE[0]?.y).toBeCloseTo(4);
    expect(Math.max(...RIM_OUTLINE.map((point) => point.y))).toBeCloseTo(96);
    expect(Math.max(...RIM_EDGE_OUTLINE.map((point) => point.y))).toBeCloseTo(101);
  });
});

describe('rimSlicePath', () => {
  it('starts straight up from the centre', () => {
    const [centre, top] = pointsOf(rimSlicePath(RIM_OUTLINE, 0, 90));

    expect(centre).toEqual({ x: 50, y: 50 });
    expect(top).toEqual({ x: 50, y: 4 });
  });

  it('ends exactly at the angle, even in the middle of a side', () => {
    const end = pointsOf(rimSlicePath(RIM_OUTLINE, 0, 207)).at(-1);
    const angle = (Math.atan2((end?.x ?? 0) - 50, 50 - (end?.y ?? 0)) * 180) / Math.PI + 360;

    expect(angle).toBeCloseTo(207, 1);
  });

  it('draws nothing when there is nothing to draw', () => {
    expect(rimSlicePath(RIM_OUTLINE, 0, 0)).toBe('M50 50Z');
  });
});

describe('rimHighlightPath', () => {
  it('only lights the left shoulder once the metal gets there', () => {
    expect(rimHighlightPath(200).match(/M/g)).toHaveLength(1);
    expect(rimHighlightPath(330).match(/M/g)).toHaveLength(2);
  });
});

describe('rimFlashPoint', () => {
  it('sits on the rim, not on the art', () => {
    const point = rimFlashPoint(180);

    expect(point.x).toBeCloseTo(50);
    expect(point.y).toBeCloseTo(94.5);
  });
});
