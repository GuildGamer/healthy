import { requireOptionalNativeModule } from 'expo-modules-core';

import { buildUpLevel } from './build-up-level';
import { FEEDBACK_HALF_BEAT_MS } from './feedback-tempo';

type HapticsModule = typeof import('expo-haptics');

export function isHapticsNativeAvailable(): boolean {
  return requireOptionalNativeModule('ExpoHaptics') != null;
}

function loadHapticsModule(): HapticsModule | null {
  try {
    // Deferred require keeps this file import-safe when ExpoHaptics is absent.
    // Prefer require so Jest mocks apply (dynamic import does not).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-haptics') as HapticsModule;
  } catch {
    return null;
  }
}

/**
 * Stays silent when the native module is missing, so a JS-only update on an
 * older binary cannot break the screen that buzzes.
 */
async function playHaptic(play: (haptics: HapticsModule) => Promise<void>): Promise<void> {
  if (!isHapticsNativeAvailable()) {
    return;
  }

  const haptics = loadHapticsModule();
  if (!haptics) {
    return;
  }

  try {
    await play(haptics);
  } catch {
    // A flourish must never fail the act it is celebrating. Silenced haptics,
    // Low Power Mode, and unsupported hardware all land here.
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Selection tick for a control that changed, such as the bottom tab bar. */
export async function playTickHaptic(): Promise<void> {
  await playHaptic((haptics) => haptics.selectionAsync());
}

/** A light tap that confirms something small was sent, such as a cheer. */
export async function playTapHaptic(): Promise<void> {
  await playHaptic((haptics) => haptics.impactAsync(haptics.ImpactFeedbackStyle.Light));
}

/** The platform's error buzz, once, when an action is refused. */
export async function playErrorHaptic(): Promise<void> {
  await playHaptic((haptics) => haptics.notificationAsync(haptics.NotificationFeedbackType.Error));
}

/** Success buzz when a goal lands. */
export async function playDoneHaptic(): Promise<void> {
  await playHaptic((haptics) =>
    haptics.notificationAsync(haptics.NotificationFeedbackType.Success),
  );
}

/**
 * Two hits a half-beat apart: Medium, then Success. Used for clearing the day,
 * streak milestones, and contest wins.
 */
export async function playMilestoneHaptic(): Promise<void> {
  await playHaptic(async (haptics) => {
    await haptics.impactAsync(haptics.ImpactFeedbackStyle.Medium);
    await wait(FEEDBACK_HALF_BEAT_MS);
    await haptics.notificationAsync(haptics.NotificationFeedbackType.Success);
  });
}

/** How hard a filling bar should buzz at this fraction of full. */
export async function playBuildUpHaptic(fraction: number): Promise<void> {
  const level = buildUpLevel(fraction);
  if (level === 'tick') {
    await playTickHaptic();
    return;
  }

  await playHaptic((haptics) => {
    const style =
      level === 'light'
        ? haptics.ImpactFeedbackStyle.Light
        : level === 'medium'
          ? haptics.ImpactFeedbackStyle.Medium
          : haptics.ImpactFeedbackStyle.Heavy;
    return haptics.impactAsync(style);
  });
}

/** The splash bolt landing: the one firm hit of the launch. */
export async function playStrikeHaptic(): Promise<void> {
  await playHaptic((haptics) => haptics.impactAsync(haptics.ImpactFeedbackStyle.Medium));
}

/** The splash tile bursting open onto the app: lighter than the strike. */
export async function playBurstHaptic(): Promise<void> {
  await playHaptic((haptics) => haptics.impactAsync(haptics.ImpactFeedbackStyle.Light));
}
