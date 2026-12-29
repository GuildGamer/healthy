import { PODIUM_FRONT_MAX, PODIUM_FRONT_MIN, podiumHeights, podiumSlots } from './podium-layout';

describe('podiumHeights', () => {
  it('stands first tallest and shows how far behind the others are', () => {
    const [first, second, third] = podiumHeights([52, 47, 38]);
    expect(first).toBe(PODIUM_FRONT_MAX);
    expect(second).toBeLessThan(first!);
    expect(third).toBeLessThan(second!);
  });

  it('draws a closer race closer', () => {
    expect(podiumHeights([100, 90])[1]).toBeGreaterThan(podiumHeights([100, 70])[1]!);
  });

  it('still shows a step when one rep separates two people', () => {
    const [first, second] = podiumHeights([1000, 999]);
    expect(first! - second!).toBeGreaterThanOrEqual(18);
  });

  it('stands level scores level', () => {
    expect(podiumHeights([40, 40, 40])).toEqual([
      PODIUM_FRONT_MAX,
      PODIUM_FRONT_MAX,
      PODIUM_FRONT_MAX,
    ]);
  });

  it('never gets too short for the place number', () => {
    expect(podiumHeights([1000, 3, 1]).slice(1)).toEqual([PODIUM_FRONT_MIN, PODIUM_FRONT_MIN]);
  });
});

describe('podiumSlots', () => {
  it('puts the winner in the middle of three and first of two', () => {
    expect(podiumSlots(3).map((slot) => slot.index)).toEqual([1, 0, 2]);
    expect(podiumSlots(2).map((slot) => slot.index)).toEqual([0, 1]);
    expect(podiumSlots(1)).toEqual([{ index: 0, side: 'middle' }]);
    expect(podiumSlots(0)).toEqual([]);
  });
});
