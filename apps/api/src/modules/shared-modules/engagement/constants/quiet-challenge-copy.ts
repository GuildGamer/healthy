import type { DeviceMetric } from '@product/db';
import type { PushCopy } from './week-streak-copy.js';

const ACTIVITY_NAME: Partial<Record<DeviceMetric, string>> = {
  pushups: 'push-ups',
  squats: 'squats',
  plank: 'planks',
  burpees: 'burpees',
  sit_ups: 'sit-ups',
  jumping_jacks: 'jumping jacks',
  mountain_climbers: 'mountain climbers',
  lunges: 'lunges',
  walk: 'walks',
};

/** "squats", or the challenge's own title in quotes when it is not one activity. */
function activityName(metric: DeviceMetric | null, title: string): string {
  return (metric && ACTIVITY_NAME[metric]) ?? `“${title}”`;
}

export function quietAskCopy(
  challenge: { deviceMetric: DeviceMetric | null; title: string },
  idleWeeks: number,
): PushCopy {
  return {
    title: `Still want ${activityName(challenge.deviceMetric, challenge.title)}?`,
    body: `It’s been ${idleWeeks} weeks. Keep it, or take it off your list.`,
  };
}

export function quietReminderCopy(challenge: {
  deviceMetric: DeviceMetric | null;
  title: string;
}): PushCopy {
  const name = activityName(challenge.deviceMetric, challenge.title);
  return {
    title: `${name.charAt(0).toUpperCase()}${name.slice(1)}, whenever you’re ready`,
    body: 'Once is enough to get going again.',
  };
}
