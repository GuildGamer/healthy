import { leftOriginTranslateX } from './left-origin-translate';

describe('leftOriginTranslateX', () => {
  it('pins a half-filled 280pt track to the left edge', () => {
    expect(leftOriginTranslateX(280, 0.5)).toBe(-70);
  });

  it('does not shift a full bar', () => {
    expect(leftOriginTranslateX(280, 1)).toBe(0);
  });

  it('shifts an empty bar by half the track', () => {
    expect(leftOriginTranslateX(280, 0)).toBe(-140);
  });

  it('returns zero until the track has a width', () => {
    expect(leftOriginTranslateX(0, 0.5)).toBe(0);
  });
});
