import { placeGoat, posterHasGoatRoom, type NumeralAnchor } from './PosterGoat';

// A 300-wide card with 34 of padding; "40" at 120 pt, cap top at 117.
const anchor: NumeralAnchor = { capTop: 117, lastGlyphCenter: 147, lastGlyphWidth: 75, right: 184 };

describe('placeGoat', () => {
  it('stands him on the numeral with his soles on its cap top', () => {
    const place = placeGoat('flex', anchor, 88, 300, 34, []);
    expect(place).not.toBeNull();
    const height = place!.size / (600 / 575);
    const soles = place!.top + height * (1 - 4.5 / 113);
    expect(soles).toBeCloseTo(anchor.capTop, 5);
  });

  it('never covers text above the numeral', () => {
    const obstacles = [
      { x: 34, width: 81, bottom: 54 },
      { x: 203, width: 63, bottom: 54 },
    ];
    const place = placeGoat('flex', anchor, 88, 300, 34, obstacles);
    expect(place).not.toBeNull();
    for (const o of obstacles) {
      const overlapsX = o.x < place!.left + place!.size && o.x + o.width > place!.left;
      if (overlapsX) {
        expect(place!.top).toBeGreaterThanOrEqual(o.bottom);
      }
    }
  });

  it('keeps his feet on the last glyph', () => {
    const place = placeGoat('flex', anchor, 88, 300, 34, [{ x: 34, width: 90, bottom: 70 }])!;
    expect(place).not.toBeNull();
    const feet = place.left + place.size * 0.525;
    expect(Math.abs(feet - anchor.lastGlyphCenter)).toBeLessThanOrEqual(anchor.lastGlyphWidth / 2);
  });

  it('leaves him out when there is no room', () => {
    expect(placeGoat('flex', anchor, 88, 300, 34, [{ x: 0, width: 300, bottom: 100 }])).toBeNull();
  });

  it('does not let the card edge push his feet off the glyph', () => {
    const edge: NumeralAnchor = {
      capTop: 117,
      lastGlyphCenter: 262,
      lastGlyphWidth: 20,
      right: 272,
    };
    const place = placeGoat('flex', edge, 88, 300, 34, []);
    if (place) {
      expect(Math.abs(place.left + place.size * 0.525 - edge.lastGlyphCenter)).toBeLessThanOrEqual(
        10,
      );
    }
  });
});

describe('posterHasGoatRoom', () => {
  it('wants a short number, no facts strip and no route', () => {
    expect(posterHasGoatRoom('40', false, false)).toBe(true);
    expect(posterHasGoatRoom('1st', false, false)).toBe(true);
    expect(posterHasGoatRoom('Logged', false, false)).toBe(false);
    expect(posterHasGoatRoom('1,240', false, false)).toBe(false);
    expect(posterHasGoatRoom('40', true, false)).toBe(false);
    expect(posterHasGoatRoom('40', false, true)).toBe(false);
  });
});
