import { frameStage } from './stage-framing';

/** Points above and below the camera's target that the jump needs at full size. */
const REACH_ABOVE = 215;
const DROP_BELOW = 210;

describe('frameStage', () => {
  it.each([
    ['the phone it was composed on', 390, 515],
    ['a small phone', 375, 330],
    ['a small Android phone', 360, 280],
    ['a large phone', 440, 600],
    ['a tall phone with two buttons', 412, 640],
    ['a tablet', 820, 850],
  ])('fits the whole jump between wordmark and buttons on %s', (_name, width, height) => {
    const headroom = 45;
    const { scale, focusY } = frameStage({ width, height, headroom });

    expect(focusY - REACH_ABOVE * scale).toBeGreaterThanOrEqual(headroom);
    expect(focusY + DROP_BELOW * scale).toBeLessThanOrEqual(height);
  });

  it('matches the approved design at its own size', () => {
    expect(frameStage({ width: 390, height: 515, headroom: 45 })).toMatchObject({
      scale: 1,
      focusY: 298,
    });
  });
});
