import { act, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { SplashScreen } from './SplashScreen';
import { SPLASH_EXIT_FADE_MS, SPLASH_MAX_HOLD_MS } from './constants/splash-intro';
import { burstDelay, burstTiming, strikeTiming } from './splash-strike-curves';

type SplashProps = ComponentProps<typeof SplashScreen>;

const STRIKE = strikeTiming();
const BURST = burstTiming();
/** When the burst begins for a launch that was ready from the start. */
const EARLIEST_BURST_MS = burstDelay(0);
/** Long enough for a strike that started at once and the burst that follows it. */
const STRIKE_AND_BURST_MS = EARLIEST_BURST_MS + BURST.done + 50;

/** Renders, then lets the Reduce Motion lookup settle. */
async function renderSplash(props: SplashProps) {
  const view = render(<SplashScreen {...props} />);
  await act(async () => undefined);
  return view;
}

function advance(milliseconds: number) {
  act(() => {
    jest.advanceTimersByTime(milliseconds);
  });
}

/** Native-driven frames never reach rendered props in tests, so the strike is seen through the clocks started. */
function clockRuns(timing: jest.SpyInstance) {
  return timing.mock.calls
    .map(([, config]) => config as Animated.TimingAnimationConfig)
    .filter((config) => config.toValue === config.duration);
}

describe('SplashScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the icon and the Beatset wordmark', async () => {
    await renderSplash({ hasNativeSplashHidden: false, isReady: false, onExited: jest.fn() });

    expect(screen.getByTestId('splash-screen')).toBeOnTheScreen();
    expect(screen.getByLabelText('Beatset')).toBeOnTheScreen();
    expect(screen.getByText('Beatset')).toBeOnTheScreen();
  });

  it('strikes as soon as the native splash hides', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const view = await renderSplash({ hasNativeSplashHidden: false, isReady: false, onExited: jest.fn() });
    expect(clockRuns(timing)).toHaveLength(0);

    view.rerender(<SplashScreen hasNativeSplashHidden isReady={false} onExited={jest.fn()} />);

    expect(clockRuns(timing)).toHaveLength(1);
  });

  it('lets the strike land before bursting when launch is ready at once', async () => {
    const onExited = jest.fn();
    await renderSplash({ hasNativeSplashHidden: true, isReady: true, onExited });

    expect(screen.getByTestId('splash-screen')).toHaveProp('pointerEvents', 'none');
    advance(STRIKE.introEnd);
    expect(onExited).not.toHaveBeenCalled();

    advance(STRIKE_AND_BURST_MS - STRIKE.introEnd);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('fades out with Reduce Motion instead of bursting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = jest.spyOn(Animated, 'timing');
    const onExited = jest.fn();
    const view = await renderSplash({ hasNativeSplashHidden: false, isReady: false, onExited });

    view.rerender(<SplashScreen hasNativeSplashHidden isReady onExited={onExited} />);
    advance(SPLASH_EXIT_FADE_MS + 50);

    expect(clockRuns(timing)).toHaveLength(0);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('stays while launch work runs, up to the maximum hold', async () => {
    const onExited = jest.fn();
    await renderSplash({ hasNativeSplashHidden: true, isReady: false, onExited });

    advance(SPLASH_MAX_HOLD_MS - 1);

    expect(onExited).not.toHaveBeenCalled();
  });

  it('fails open after the maximum hold even if launch never settles', async () => {
    const onExited = jest.fn();
    await renderSplash({ hasNativeSplashHidden: true, isReady: false, onExited });

    advance(SPLASH_MAX_HOLD_MS);
    advance(BURST.done + 50);

    expect(onExited).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('splash-screen')).toHaveProp('pointerEvents', 'none');
  });

  it('waits for the native splash before it can leave', async () => {
    const onExited = jest.fn();
    await renderSplash({ hasNativeSplashHidden: false, isReady: true, onExited });

    advance(STRIKE_AND_BURST_MS);

    expect(onExited).not.toHaveBeenCalled();
  });
});
