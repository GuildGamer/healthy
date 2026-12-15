import * as Haptics from 'expo-haptics';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { FEEDBACK_HALF_BEAT_MS } from './feedback-tempo';
import {
  isHapticsNativeAvailable,
  playBuildUpHaptic,
  playDoneHaptic,
  playMilestoneHaptic,
  playTapHaptic,
  playTickHaptic,
} from './haptics';

jest.mock('expo-modules-core', () => {
  const actual = jest.requireActual('expo-modules-core') as object;
  return {
    ...actual,
    requireOptionalNativeModule: jest.fn(),
  };
});

const mockedRequire = requireOptionalNativeModule as jest.MockedFunction<
  typeof requireOptionalNativeModule
>;

describe('haptics', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('treats a missing native module as unavailable', () => {
    mockedRequire.mockReturnValue(null);
    expect(isHapticsNativeAvailable()).toBe(false);
  });

  it('stays silent when the native module is missing', async () => {
    mockedRequire.mockReturnValue(null);

    await playDoneHaptic();

    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('plays a success buzz when the native module is installed', async () => {
    mockedRequire.mockReturnValue({});

    await playDoneHaptic();

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('swallows a haptics failure so the rep still counts', async () => {
    mockedRequire.mockReturnValue({});
    (Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(
      new Error('Vibrator unavailable'),
    );

    await expect(playDoneHaptic()).resolves.toBeUndefined();
  });

  it('plays a light tap', async () => {
    mockedRequire.mockReturnValue({});

    await playTapHaptic();

    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('plays a selection tick', async () => {
    mockedRequire.mockReturnValue({});

    await playTickHaptic();

    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it('stays silent on a tick when the native module is missing', async () => {
    mockedRequire.mockReturnValue(null);

    await playTickHaptic();

    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('plays Medium then Success a half-beat apart for a Milestone', async () => {
    mockedRequire.mockReturnValue({});

    const pending = playMilestoneHaptic();
    await Promise.resolve();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(FEEDBACK_HALF_BEAT_MS);
    await pending;

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('builds up from tick to heavy as a bar fills', async () => {
    mockedRequire.mockReturnValue({});

    await playBuildUpHaptic(0.2);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);

    await playBuildUpHaptic(0.6);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);

    await playBuildUpHaptic(0.9);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);

    await playBuildUpHaptic(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Heavy);
  });
});
