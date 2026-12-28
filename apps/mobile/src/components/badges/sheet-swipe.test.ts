import {
  SHEET_STEP,
  sheetBadgePose,
  sheetDistance,
  sheetDragOffset,
  sheetDrawCentre,
  sheetReleaseVelocity,
  sheetMetalOpacity,
  sheetRestOffset,
  sheetSnapIndex,
  sheetTapStep,
  sheetVisibleIndexes,
} from './sheet-swipe';

describe('sheetSnapIndex', () => {
  it('moves one badge for any real swipe, even a short slow one', () => {
    expect(sheetSnapIndex(2, 8, -16, 0)).toBe(3);
    expect(sheetSnapIndex(2, 8, 16, 0)).toBe(1);
    expect(sheetSnapIndex(2, 8, -60, 0)).toBe(3);
  });

  it('never moves more than one, however long or fast the swipe', () => {
    expect(sheetSnapIndex(2, 8, -140, 0)).toBe(3);
    expect(sheetSnapIndex(2, 8, -340, -3000)).toBe(3);
    expect(sheetSnapIndex(5, 8, 340, 3000)).toBe(4);
  });

  it('lets a flick count even when the finger barely moved', () => {
    expect(sheetSnapIndex(2, 8, -6, -400)).toBe(3);
    expect(sheetSnapIndex(2, 8, 6, 400)).toBe(1);
  });

  it('does not snap back when the finger wobbles as it lifts', () => {
    expect(sheetSnapIndex(2, 8, -30, 250)).toBe(3);
    expect(sheetSnapIndex(2, 8, 30, -250)).toBe(1);
  });

  it('stays put for a nudge, or a clear flick back', () => {
    expect(sheetSnapIndex(2, 8, -8, 0)).toBe(2);
    expect(sheetSnapIndex(2, 8, -40, 600)).toBe(2);
    expect(sheetSnapIndex(2, 8, 40, -600)).toBe(2);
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

describe('sheetDragOffset', () => {
  const from = sheetRestOffset(3);

  it('follows the finger as far as the next badge', () => {
    expect(sheetDragOffset(from + 40, 3, 8)).toBe(from + 40);
    expect(sheetDragOffset(from - SHEET_STEP, 3, 8)).toBe(sheetRestOffset(2));
  });

  it('holds at the next badge on a long drag, so it lands where it looks', () => {
    const dragged = sheetDragOffset(from + SHEET_STEP * 3, 3, 8);

    expect(dragged).toBeGreaterThan(sheetRestOffset(4));
    expect(dragged).toBeLessThan(sheetRestOffset(4) + SHEET_STEP / 3);
  });

  it('gives a little past the first and last badge', () => {
    expect(sheetDragOffset(-100, 0, 8)).toBe(-30);
    expect(sheetDragOffset(sheetRestOffset(7) + 100, 7, 8)).toBe(sheetRestOffset(7) + 30);
  });
});

describe('sheetReleaseVelocity', () => {
  it('keeps a gentle pace, and slows a hard flick to what the way left can take', () => {
    expect(sheetReleaseVelocity(-300, 340, 440)).toBe(300);
    expect(sheetReleaseVelocity(-3000, 340, 440)).toBe(1200);
    expect(sheetReleaseVelocity(3000, 100, 0)).toBe(-1200);
  });

  it('is still when the row is already there, or the finger moved away', () => {
    expect(sheetReleaseVelocity(-3000, 450, 440)).toBe(0);
    expect(sheetReleaseVelocity(300, 340, 440)).toBe(0);
  });
});

describe('sheetTapStep', () => {
  it('goes to the badge on the side you tap, and nowhere from the middle one', () => {
    expect(sheetTapStep(30, 390, 272)).toBe(-1);
    expect(sheetTapStep(360, 390, 272)).toBe(1);
    expect(sheetTapStep(195, 390, 272)).toBe(0);
    expect(sheetTapStep(270, 390, 272)).toBe(0);
  });
});

describe('sheetMetalOpacity', () => {
  it('is gone by the time a badge is a neighbour', () => {
    expect(sheetMetalOpacity(0)).toBe(1);
    expect(sheetMetalOpacity(0.4)).toBeCloseTo(0.5);
    expect(sheetMetalOpacity(-1)).toBe(0);
  });
});

describe('sheetDrawCentre', () => {
  it('draws nothing new for a one-badge swipe', () => {
    expect(sheetDrawCentre(5, 6)).toBe(5);
    expect(sheetDrawCentre(5, 4)).toBe(5);
  });

  it('moves at once when the next badge would be missing', () => {
    expect(sheetDrawCentre(5, 7)).toBe(7);
    expect(sheetDrawCentre(5, 2)).toBe(2);
  });

  it('always has the badge either side of the middle drawn', () => {
    for (let index = 1; index < 11; index += 1) {
      for (let drawn = 0; drawn < 12; drawn += 1) {
        const visible = sheetVisibleIndexes(sheetDrawCentre(drawn, index), 12);
        expect(visible).toEqual(expect.arrayContaining([index - 1, index, index + 1]));
      }
    }
  });
});

describe('sheetVisibleIndexes', () => {
  it('keeps a window wide enough for the badges within 2 of the middle', () => {
    expect(sheetVisibleIndexes(5, 12)).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });
});
