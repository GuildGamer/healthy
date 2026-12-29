import { renderHook } from '@testing-library/react-native';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { useAthleteLoop } from './use-athlete-loop';

jest.mock('@/lib/use-reduce-motion', () => ({ useReduceMotion: () => false }));
jest.mock('./use-is-app-in-foreground', () => ({ useIsAppInForeground: () => true }));

const palette: AthletePalette = {
  shade: '#000000',
  light: '#FFFFFF',
  floor: '#000000',
  accent: '#00FF00',
  shadeOpacity: 1,
};

describe('useAthleteLoop', () => {
  let nowMs = 0;
  let frames: FrameRequestCallback[] = [];

  beforeEach(() => {
    nowMs = 0;
    frames = [];
    jest.spyOn(performance, 'now').mockImplementation(() => nowMs);
    jest.spyOn(global, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function nextFrame(atMs: number) {
    nowMs = atMs;
    frames.shift()?.(atMs);
  }

  it('waits for each frame and rests as long as a slow one took', async () => {
    const renderer: AthleteRenderer = {
      draw: jest.fn(),
      drawStill: jest.fn(),
      clear: jest.fn(),
      waitUntilDrawn: jest.fn(() => {
        nowMs += 200;
      }),
    };
    await renderHook(() => useAthleteLoop({ renderer, palette, isPresent: true }));

    nextFrame(0);
    expect(renderer.draw).toHaveBeenCalledTimes(1);
    expect(renderer.waitUntilDrawn).toHaveBeenCalledTimes(1);

    // Drawn at 200, so nothing more is sent before 400.
    nextFrame(216);
    nextFrame(399);
    expect(renderer.draw).toHaveBeenCalledTimes(1);

    nextFrame(400);
    expect(renderer.draw).toHaveBeenCalledTimes(2);
  });
});
