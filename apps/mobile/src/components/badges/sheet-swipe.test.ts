import {
  SHEET_STEP,
  sheetBadgePose,
  sheetDistance,
  sheetMetalOpacity,
  sheetRestOffset,
  sheetSnapIndex,
  sheetVisibleIndexes,
} from './sheet-swipe';

describe('sheetSnapIndex', () => {
  it('springs back under a quarter step and commits past it', () => {
    expect(sheetSnapIndex(2, 8, -20, 0)).toBe(2);
    expect(sheetSnapIndex(2, 8, -SHEET_STEP / 4, 0)).toBe(3);
    expect(sheetSnapIndex(2, 8, SHEET_STEP / 4, 0)).toBe(1);
  });

  it('lets a flick commit even when the finger barely moved', () => {
    expect(sheetSnapIndex(2, 8, -8, -400)).toBe(3);
    expect(sheetSnapIndex(2, 8, 8, 400)).toBe(1);
  });

  it('stops at both ends', () => {
    expect(sheetSnapIndex(0, 8, 80, 0)).toBe(0);
    expect(sheetSnapIndex(0, 8, 10, 800)).toBe(0);
    expect(sheetSnapIndex(7, 8, -80, 0)).toBe(7);
    expect(sheetSnapIndex(7, 8, -10, -800)).toBe(7);
  });
});

describe('sheetBadgePose', () => {
  it('places the next badge to the right, smaller and tilted', () => {
    expect(sheetBadgePose(0, false)).toEqual({
      translateX: 0,
      translateY: 0,
      rotateDeg: 0,
      scale: 1,
      opacity: 1,
    });
    expect(sheetBadgePose(1, false)).toEqual({
      translateX: 172,
      translateY: 14,
      rotateDeg: 8,
      scale: 0.38,
      opacity: 0.55,
    });
  });

  it('changes in place under Reduce Motion', () => {
    expect(sheetBadgePose(1, true).opacity).toBe(0);
    expect(sheetBadgePose(0, true).scale).toBe(1);
  });
});

describe('sheetDistance', () => {
  it('depends only on where the row is, so a new middle badge never moves it', () => {
    const settled = sheetRestOffset(3);

    expect(sheetDistance(3, settled)).toBe(0);
    expect(sheetDistance(2, settled)).toBe(-1);
    expect(sheetDistance(3, settled - SHEET_STEP / 2)).toBe(0.5);
  });
});

describe('sheetMetalOpacity', () => {
  it('is gone by the time a badge is a neighbour', () => {
    expect(sheetMetalOpacity(0)).toBe(1);
    expect(sheetMetalOpacity(0.4)).toBeCloseTo(0.5);
    expect(sheetMetalOpacity(-1)).toBe(0);
  });
});

describe('sheetVisibleIndexes', () => {
  it('keeps a window wide enough for the badges within 2 of the middle', () => {
    expect(sheetVisibleIndexes(5, 12)).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });
});
