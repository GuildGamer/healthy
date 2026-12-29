import { renderHook } from '@testing-library/react-native';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { useAthleteLoop } from './use-athlete-loop';

let mockIsAppActive = true;
jest.mock('./use-is-app-active', () => ({ useIsAppActive: () => mockIsAppActive }));
jest.mock('@/lib/use-reduce-motion', () => ({ useReduceMotion: () => false }));

const PALETTE = {} as AthletePalette;
const TICK_MS = 16;

/** Plays screen refreshes against a renderer whose every draw takes `drawMs`. */
function playTicks(drawMs: number, ticks: number): jest.Mock {
  let nowMs = 1000;
  let pending: FrameRequestCallback | null = null;
  jest.spyOn(performance, 'now').mockImplementation(() => nowMs);
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
    pending = callback;
    return 1;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);
  const draw = jest.fn(() => {
    nowMs += drawMs;
  });
  const renderer: AthleteRenderer = { draw, drawStill: jest.fn(), clear: jest.fn() };
  renderHook(() => useAthleteLoop({ renderer, palette: PALETTE, isPresent: true }));
  for (let tick = 0; tick < ticks; tick += 1) {
    const callback = pending as FrameRequestCallback | null;
    pending = null;
    callback?.(nowMs);
    nowMs += TICK_MS;
  }
  return draw;
}

describe('useAthleteLoop', () => {
  beforeEach(() => {
    mockIsAppActive = true;
  });
  afterEach(() => jest.restoreAllMocks());

  it('draws on every refresh when the phone keeps up', () => {
    expect(playTicks(2, 10)).toHaveBeenCalledTimes(10);
  });

  it('leaves the app time to respond between slow frames', () => {
    // 40 ms to draw, then refreshes at 16, 32 and 48 ms: the third is the first past the rest.
    expect(playTicks(40, 9)).toHaveBeenCalledTimes(3);
  });

  it('stops while the app is not active', () => {
    mockIsAppActive = false;

    expect(playTicks(2, 5)).not.toHaveBeenCalled();
  });
});
