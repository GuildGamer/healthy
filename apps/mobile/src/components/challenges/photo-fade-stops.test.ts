import { PHOTO_FADE_STOPS } from './photo-fade-stops';

describe('PHOTO_FADE_STOPS', () => {
  it('starts clear, below the face, and ends at the foot of the card', () => {
    const first = PHOTO_FADE_STOPS[0];
    const last = PHOTO_FADE_STOPS[PHOTO_FADE_STOPS.length - 1];

    expect(first?.offset).toBeCloseTo(0.36);
    expect(first?.opacity).toBe(0);
    expect(last?.offset).toBe(1);
    expect(last?.opacity).toBeCloseTo(0.93);
  });

  it('only ever gets darker towards the foot', () => {
    PHOTO_FADE_STOPS.slice(1).forEach((stop, index) => {
      const above = PHOTO_FADE_STOPS[index];
      expect(stop.offset).toBeGreaterThan(above?.offset ?? 1);
      expect(stop.opacity).toBeGreaterThanOrEqual(above?.opacity ?? 1);
    });
  });
});
