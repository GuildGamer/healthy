import { act } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { SPLASH_EXIT_FADE_MS } from './constants/splash-intro';
import { createSplashIntroMotion, type SplashIntroMotion } from './splash-intro-motion';
import { burstDelay, burstTiming, strikeTiming } from './splash-strike-curves';

const STRIKE = strikeTiming();
const BURST = burstTiming();

function advance(milliseconds: number) {
  act(() => {
    jest.advanceTimersByTime(milliseconds);
  });
}

/** Native-driven values never report their frames back to JS in tests, so motion is seen through the animations started. */
function clockAnimations(timing: jest.SpyInstance, clock: Animated.Value) {
  return timing.mock.calls
    .filter(([value]) => value === clock)
    .map(([, config]) => config as Animated.TimingAnimationConfig);
}

describe('createSplashIntroMotion', () => {
  let timing: jest.SpyInstance;
  let cues: { onStrike: jest.Mock; onBurst: jest.Mock };
  let motion: SplashIntroMotion;

  beforeEach(() => {
    jest.useFakeTimers();
    timing = jest.spyOn(Animated, 'timing');
    cues = { onStrike: jest.fn(), onBurst: jest.fn() };
    motion = createSplashIntroMotion(cues);
  });

  afterEach(() => {
    motion.stop();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('runs the strike once, buzzing as the bolt lands', () => {
    motion.startIntro(false);
    motion.startIntro(false);

    const intro = clockAnimations(timing, motion.introClock);
    expect(intro).toHaveLength(1);
    expect(intro[0]?.toValue).toBe(STRIKE.introEnd);

    advance(STRIKE.impact - 1);
    expect(cues.onStrike).not.toHaveBeenCalled();
    advance(1);
    expect(cues.onStrike).toHaveBeenCalledTimes(1);
  });

  it('waits for the strike to land before bursting, even when ready at once', () => {
    const onExited = jest.fn();
    motion.startIntro(false);
    motion.exit(onExited);

    const burst = clockAnimations(timing, motion.exitClock);
    expect(burst).toHaveLength(1);
    const delay = burstDelay(0);
    expect(burst[0]?.delay).toBeCloseTo(delay);
    expect(delay).toBeGreaterThanOrEqual(STRIKE.introEnd);

    advance(delay - 1);
    expect(onExited).not.toHaveBeenCalled();

    advance(1 + BURST.growStart);
    expect(cues.onBurst).toHaveBeenCalledTimes(1);

    advance(BURST.done);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('ignores a second exit', () => {
    const onExited = jest.fn();
    motion.startIntro(false);
    motion.exit(onExited);
    motion.exit(onExited);

    expect(clockAnimations(timing, motion.exitClock)).toHaveLength(1);
  });

  it('never moves the icon with Reduce Motion, and fades out instead of bursting', () => {
    const onExited = jest.fn();
    motion.startIntro(true);
    motion.exit(onExited);

    expect(clockAnimations(timing, motion.introClock)).toHaveLength(0);
    expect(clockAnimations(timing, motion.exitClock)).toHaveLength(0);

    advance(SPLASH_EXIT_FADE_MS + 50);
    expect(onExited).toHaveBeenCalledTimes(1);
    expect(cues.onStrike).not.toHaveBeenCalled();
  });

  it('cancels pending buzzes when stopped', () => {
    motion.startIntro(false);
    motion.stop();

    advance(STRIKE.introEnd);
    expect(cues.onStrike).not.toHaveBeenCalled();
  });
});
