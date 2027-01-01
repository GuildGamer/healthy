import { act, renderHook } from '@testing-library/react-native';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { useAthleteLoop } from './use-athlete-loop';

let mockIsAppActive = true;
jest.mock('./use-is-app-active', () => ({ useIsAppActive: () => mockIsAppActive }));
jest.mock('@/lib/use-reduce-motion', () => ({ useReduceMotion: () => false }));

const palette: AthletePalette = {
  shade: '#000000',
  light: '#FFFFFF',
  floor: '#000000',
  accent: '#00FF00',
  shadeOpacity: 1,
};
const TICK_MS = 16;

/** Plays screen refreshes for a while on a phone that takes `drawMs` over each frame. */
function play(drawMs: number, forMs: number) {
  let nowMs = 1000;
  let pending: FrameRequestCallback | null = null;
  jest.spyOn(performance, 'now').mockImplementation(() => nowMs);
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
    pending = callback;
    return 1;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);

  const calls: string[] = [];
  const renderer: AthleteRenderer = {
    draw: () => calls.push('draw'),
    drawStill: () => calls.push('still'),
    clear: () => calls.push('clear'),
    waitUntilDrawn: () => {
      calls.push('wait');
      nowMs += drawMs;
    },
  };
  renderHook(() => useAthleteLoop({ renderer, palette, isPresent: true }));
  while (nowMs < 1000 + forMs) {
    const callback = pending as FrameRequestCallback | null;
    pending = null;
    act(() => callback?.(nowMs));
    nowMs += TICK_MS;
  }
  return calls;
}

const count = (calls: string[], name: string) => calls.filter((call) => call === name).length;

describe('useAthleteLoop', () => {
  beforeEach(() => {
    mockIsAppActive = true;
  });
  afterEach(() => jest.restoreAllMocks());

  it('waits for the last frame before sending the next', () => {
    expect(play(0, TICK_MS * 2)).toEqual(['wait', 'draw', 'wait', 'draw']);
  });

  it('draws on every refresh when the phone keeps up', () => {
    expect(count(play(0, TICK_MS * 30), 'draw')).toBe(30);
  });

  it('spends no more than half the time drawing on a slow phone', () => {
    const drawn = count(play(40, 4000), 'draw');

    expect(drawn * 40).toBeLessThanOrEqual(2000);
    expect(drawn).toBeGreaterThan(30);
  });

  it('settles on a still picture when the phone cannot keep up at all', () => {
    const calls = play(150, 9000);

    expect(calls.at(-1)).toBe('still');
    expect(count(calls, 'still')).toBe(1);
  });

  it('draws nothing while the app is not active', () => {
    mockIsAppActive = false;

    expect(play(0, 200)).toEqual([]);
  });

  it('gives up when a frame throws', () => {
    const onFailed = jest.fn();
    const renderer: AthleteRenderer = {
      draw: () => {
        throw new Error('gl');
      },
      drawStill: () => undefined,
      clear: () => undefined,
      waitUntilDrawn: () => undefined,
    };
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(1000);
      return 1;
    });

    renderHook(() => useAthleteLoop({ renderer, palette, isPresent: true, onFailed }));

    expect(onFailed).toHaveBeenCalledTimes(1);
  });
});
