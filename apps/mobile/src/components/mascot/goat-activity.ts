import type { MatchMetric } from '@product/client';

/** Every activity the goat can show: the scored metrics, plus an open "any daily" streak. */
export type GoatActivity = MatchMetric | 'any_daily';

export const GOAT_ACTIVITIES = [
  'any_daily',
  'pushups',
  'squats',
  'plank',
  'jumping_jacks',
  'burpees',
  'sit_ups',
  'mountain_climbers',
  'lunges',
  'walk',
] as const satisfies readonly GoatActivity[];

const GOAT_ACTIVITY_SET: ReadonlySet<string> = new Set(GOAT_ACTIVITIES);

/** Whether a metric or choice has a goat loop, such as a catalog challenge's capture metric. */
export function isGoatActivity(value: string | null | undefined): value is GoatActivity {
  return value != null && GOAT_ACTIVITY_SET.has(value);
}

/**
 * How to do each activity and why it helps, for the workout sheet. One or two
 * plain sentences each, in the voice of a friend who trains.
 */
export const WORKOUT_GUIDE: Record<GoatActivity, { how: string; why: string }> = {
  any_daily: {
    how: 'Each person picks their own daily move, from a walk to a workout. Everyone works on what matters to them, every day.',
    why: 'Builds the habit of moving daily, which matters more than any single exercise.',
  },
  pushups: {
    how: 'Hands under your shoulders, body in one straight line. Lower your chest to just above the floor, then press back up.',
    why: 'Builds your chest, shoulders and arms, and works your core to hold you straight.',
  },
  squats: {
    how: 'Feet shoulder-width apart. Sit your hips back and down until your thighs are about level, then stand back up.',
    why: 'Strengthens your legs and glutes, and helps everyday moves like climbing stairs.',
  },
  plank: {
    how: 'Forearms or hands on the floor, body straight from head to heels. Hold it without letting your hips sag.',
    why: 'Builds core strength and steadiness, which helps protect your back.',
  },
  jumping_jacks: {
    how: 'Jump your feet out as your arms swing overhead, then jump back in with your arms down. Keep a steady rhythm.',
    why: 'Gets your heart rate up fast and warms up your whole body.',
  },
  burpees: {
    how: 'Squat, plant your hands, kick back to a plank, hop your feet in, then jump up with your arms overhead.',
    why: 'A full-body move that builds strength and fitness at the same time.',
  },
  sit_ups: {
    how: 'Lie back with knees bent and feet flat, fingertips behind your ears. Curl up toward your knees, then lower slowly.',
    why: 'Strengthens your abs and the muscles that help you sit up and bend.',
  },
  mountain_climbers: {
    how: 'From a high plank, drive one knee toward your chest, then switch legs quickly, like running in place.',
    why: 'Works your core and gets your heart pumping.',
  },
  lunges: {
    how: 'Step one foot forward and lower until both knees bend, back knee near the floor. Push back up and switch legs.',
    why: 'Strengthens each leg on its own and improves your balance.',
  },
  walk: {
    how: 'Walk at a pace that feels brisk but comfortable. Walks your phone or watch already tracks count.',
    why: 'Good for your heart, mood and energy, and easy to fit into any day.',
  },
};

export const WORKOUT_GUIDE_COPY = {
  howTitle: 'How to do it',
  whyTitle: 'Why it helps',
  infoLabel: (name: string) => `About ${name}`,
  infoHint: 'Shows how to do it and why it helps',
  back: 'Back to all activities',
  choose: (name: string) => `Choose ${name}`,
} as const;
