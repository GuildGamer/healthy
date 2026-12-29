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

export interface WorkoutGuideEntry {
  /** One line on why it helps, in the voice. */
  why: string;
  /** Two to four beats, in the order he does them. Absent when `paragraph` is used. */
  steps?: readonly string[];
  /** The steps are things to keep in mind, all at once (a hold or a walk), so none lights up. */
  stepsAreCues?: true;
  /** A short tip under a two-beat move. */
  tip?: string;
  /** Plain words in place of steps, for an activity with no single move. */
  paragraph?: string;
  /** How it is counted. */
  counted: string;
  countedBy: 'camera' | 'device' | 'none';
  /**
   * What is drawn under the clip: a mat, a plain floor line (a walk on a mat
   * reads as a treadmill), or nothing, where the clip is the 3D figure and
   * already has its own mat.
   */
  ground: 'mat' | 'floor' | 'baked';
  /** How long each step stays lit, where a move needs longer than `STEP_LIT_MS`. */
  stepMs?: number;
}

const CAMERA_REPS = 'The camera counts every rep';

/**
 * The workout sheet: why each move helps, and its steps in the order you do
 * them. See WorkoutSheet in the design system.
 */
export const WORKOUT_GUIDE: Record<GoatActivity, WorkoutGuideEntry> = {
  any_daily: {
    why: 'The habit of moving every day matters more than any one move.',
    paragraph:
      'Everyone picks their own move each day, from a walk to a full workout. Finish any daily challenge and the day is yours.',
    counted: 'Nothing extra to log',
    countedBy: 'none',
    ground: 'mat',
  },
  pushups: {
    why: 'Chest, shoulders and arms, with your core holding the line.',
    steps: [
      'Lower your chest to just above the floor',
      'Press back up',
      'Hold one straight line, head to heels',
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
  },
  squats: {
    why: 'Legs and glutes, the ones that carry you up every stair.',
    steps: [
      'Sit your hips back and down, thighs about level',
      'Drive back up through your heels',
      'Stand tall, feet shoulder-width apart',
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
  },
  plank: {
    why: 'Core strength that helps protect your back.',
    steps: [
      'Forearms under your shoulders',
      'One straight line, head to heels',
      "Don't let your hips sag",
    ],
    stepsAreCues: true,
    counted: 'The camera times your hold',
    countedBy: 'camera',
    ground: 'baked',
  },
  jumping_jacks: {
    why: 'The quickest way to get your heart going and warm up everything.',
    steps: ['Jump your feet out, arms overhead', 'Jump back in, arms down'],
    tip: 'Land soft and keep a steady rhythm.',
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
  },
  burpees: {
    why: 'Everything at once: strength and fitness in one move.',
    steps: [
      'Squat and plant your hands',
      'Kick back to a plank',
      'Hop your feet back in',
      'Jump up, arms overhead',
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
  },
  sit_ups: {
    why: 'Your abs, and the muscles you use every time you sit up or bend.',
    steps: [
      'Lie back, knees bent, hands locked behind your head',
      'Curl up toward your knees',
      'Lower back down slowly',
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
  },
  mountain_climbers: {
    why: 'Your core does the work while your heart races.',
    steps: ['Drive one knee toward your chest', 'Switch legs, quick'],
    tip: 'Hips low, like running in place.',
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'baked',
    stepMs: 3200,
  },
  lunges: {
    why: 'Each leg works on its own, so your balance gets a workout too.',
    steps: ['Step forward and lower, back knee near the floor', 'Push back up', 'Switch legs'],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    ground: 'mat',
  },
  walk: {
    why: 'Easy to fit into any day, and every walk adds up.',
    steps: [
      'Brisk, but you could still chat',
      'Swing your arms, shoulders loose',
      'Any walk counts, even to the shop',
    ],
    stepsAreCues: true,
    counted: 'Your phone or watch counts the minutes',
    countedBy: 'device',
    ground: 'floor',
  },
};

/**
 * How long each step of the workout sheet stays lit: long enough to read it
 * without hurrying. It runs on its own clock, not the clip's.
 */
export const STEP_LIT_MS = 2400;

export const WORKOUT_GUIDE_COPY = {
  infoLabel: (name: string) => `About ${name}`,
  infoHint: 'Shows how to do it and why it helps',
  back: 'Back to all activities',
  choose: 'Pick this one',
} as const;
