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

/** Frames [from, to], inclusive, of an activity's loop. Every baked frame lasts 67 ms. */
export type FrameRange = readonly [number, number];

export interface WorkoutStep {
  text: string;
  /** The loop frames this step lights on. Empty for a cue that never lights (a hold or a walk). */
  frames: readonly FrameRange[];
}

export interface WorkoutGuideEntry {
  /** One line on why it helps, in the voice. */
  why: string;
  /** Two to four beats, in the order he does them. Absent when `paragraph` is used. */
  steps?: readonly WorkoutStep[];
  /** A short tip under a two-beat move. */
  tip?: string;
  /** Plain words in place of steps, for an activity with no single move. */
  paragraph?: string;
  /** How it is counted. */
  counted: string;
  countedBy: 'camera' | 'device' | 'none';
  /** Frames in the activity's sheet loop. */
  frameCount: number;
  /** What he stands on: a mat, or a plain floor line (a walk on a mat reads as a treadmill). */
  ground: 'mat' | 'floor';
}

const CAMERA_REPS = 'The camera counts every rep';

/**
 * The workout sheet: why each move helps, and its steps timed to the frames of
 * the goat's loop so the one he is doing lights up. See WorkoutSheet in the design system.
 */
export const WORKOUT_GUIDE: Record<GoatActivity, WorkoutGuideEntry> = {
  any_daily: {
    why: 'The habit of moving every day matters more than any one move.',
    paragraph:
      'Everyone picks their own move each day, from a walk to a full workout. Finish any daily challenge and the day is yours.',
    counted: 'Nothing extra to log',
    countedBy: 'none',
    frameCount: 18,
    ground: 'mat',
  },
  pushups: {
    why: 'Chest, shoulders and arms, with your core holding the line.',
    steps: [
      { text: 'Lower your chest to just above the floor', frames: [[3, 9]] },
      { text: 'Press back up', frames: [[10, 12]] },
      {
        text: 'Hold one straight line, head to heels',
        frames: [
          [13, 17],
          [0, 2],
        ],
      },
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 18,
    ground: 'mat',
  },
  squats: {
    why: 'Legs and glutes, the ones that carry you up every stair.',
    steps: [
      { text: 'Sit your hips back and down, thighs about level', frames: [[4, 10]] },
      { text: 'Drive back up through your heels', frames: [[11, 13]] },
      {
        text: 'Stand tall, feet shoulder-width apart',
        frames: [
          [14, 17],
          [0, 3],
        ],
      },
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 18,
    ground: 'mat',
  },
  plank: {
    why: 'Core strength that helps protect your back.',
    steps: [
      { text: 'Forearms under your shoulders', frames: [] },
      { text: 'One straight line, head to heels', frames: [] },
      { text: "Don't let your hips sag", frames: [] },
    ],
    counted: 'The camera times your hold',
    countedBy: 'camera',
    frameCount: 35,
    ground: 'mat',
  },
  jumping_jacks: {
    why: 'The quickest way to get your heart going and warm up everything.',
    steps: [
      {
        text: 'Jump your feet out, arms overhead',
        frames: [
          [3, 5],
          [12, 14],
        ],
      },
      {
        text: 'Jump back in, arms down',
        frames: [
          [6, 11],
          [15, 17],
          [0, 2],
        ],
      },
    ],
    tip: 'Land soft and keep a steady rhythm.',
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 18,
    ground: 'mat',
  },
  burpees: {
    why: 'Everything at once: strength and fitness in one move.',
    steps: [
      { text: 'Squat and plant your hands', frames: [[0, 4]] },
      { text: 'Kick back to a plank', frames: [[5, 19]] },
      { text: 'Hop your feet back in', frames: [[20, 23]] },
      { text: 'Jump up, arms overhead', frames: [[24, 34]] },
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 35,
    ground: 'mat',
  },
  sit_ups: {
    why: 'Your abs, and the muscles you use every time you sit up or bend.',
    steps: [
      {
        text: 'Lie back, knees bent, fingertips behind your ears',
        frames: [
          [17, 17],
          [0, 4],
        ],
      },
      { text: 'Curl up toward your knees', frames: [[5, 11]] },
      { text: 'Lower back down slowly', frames: [[12, 16]] },
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 18,
    ground: 'mat',
  },
  mountain_climbers: {
    why: 'Your core does the work while your heart races.',
    steps: [
      { text: 'Drive one knee toward your chest', frames: [[0, 7]] },
      { text: 'Switch legs, quick', frames: [[8, 15]] },
    ],
    tip: 'Hips low, like running in place.',
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 16,
    ground: 'mat',
  },
  lunges: {
    why: 'Each leg works on its own, so your balance gets a workout too.',
    steps: [
      {
        text: 'Step forward and lower, back knee near the floor',
        frames: [
          [5, 11],
          [22, 28],
        ],
      },
      {
        text: 'Push back up',
        frames: [
          [12, 15],
          [29, 32],
        ],
      },
      {
        text: 'Switch legs',
        frames: [
          [16, 21],
          [33, 34],
          [0, 4],
        ],
      },
    ],
    counted: CAMERA_REPS,
    countedBy: 'camera',
    frameCount: 35,
    ground: 'mat',
  },
  walk: {
    why: 'Easy to fit into any day, and every walk adds up.',
    steps: [
      { text: 'Brisk, but you could still chat', frames: [] },
      { text: 'Swing your arms, shoulders loose', frames: [] },
      { text: 'Any walk counts, even to the shop', frames: [] },
    ],
    counted: 'Your phone or watch counts the minutes',
    countedBy: 'device',
    frameCount: 18,
    ground: 'floor',
  },
};

/**
 * How long each frame of the workout sheet's loop lasts. The sheet plays at
 * half the baked 15 fps so each lit step stays on long enough to read.
 */
export const GOAT_FRAME_MS = 134;

/** The step lit on a loop frame, or null when none is (a hold, a walk, a gap in the ranges). */
export function workoutStepAt(entry: WorkoutGuideEntry, frame: number): number | null {
  const steps = entry.steps ?? [];
  const index = steps.findIndex((step) =>
    step.frames.some(([from, to]) => frame >= from && frame <= to),
  );
  return index < 0 ? null : index;
}

/** Whether any step lights up as the goat moves. */
export function workoutStepsFollowLoop(entry: WorkoutGuideEntry): boolean {
  return (entry.steps ?? []).some((step) => step.frames.length > 0);
}

export const WORKOUT_GUIDE_COPY = {
  infoLabel: (name: string) => `About ${name}`,
  infoHint: 'Shows how to do it and why it helps',
  back: 'Back to all activities',
  choose: 'Pick this one',
} as const;
