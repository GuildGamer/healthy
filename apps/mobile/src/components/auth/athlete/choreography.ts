import { type Pose, withHandsAtChest } from './skeleton';
import { clamp, mix, smootherstep, type Vec3 } from './vector';

/** One full set: two squats, two push-ups, a jump, back to the start. Seconds, before slow motion. */
export const SET_SECONDS = 9.15;

const STANDING: Pose = {
  pelvis: [-0.008, 0.955],
  spine: [0, 0.02, 0, 0, 0.05],
  wrist: [0.07, 0.905, 0.27],
  elbowPoints: [-1, 0, 0.3],
  handPoints: [0.15, -1, -0.05],
  thumbSide: [1, 0.1, -0.2],
  ankle: [0, 0.0736, 0.17],
  kneePoints: [1, 0, 0.22],
  footPoints: [0.139, -0.04, 0.02],
  toesPoint: [1, 0, 0.14],
};

const READY = withHandsAtChest({ ...STANDING, spine: [0, 0.02, 0, 0, 0.22] });

const SQUAT = withHandsAtChest({
  ...STANDING,
  pelvis: [-0.255, 0.5],
  spine: [0.62, 0.46, 0.24, 0.06, 0.22],
  kneePoints: [1, 0.05, 0.34],
});

const PUSH_UP_ANKLE = { x: -0.98, y: 0.17 } as const;
const ANKLE_TO_PELVIS = 0.884;

/** `depth` 0 is arms straight, 1 is chest at the floor; the body stays one line. */
function pushUp(depth: number): Pose {
  const slope = mix(0.318, 0.085, depth);
  const bodyLean = Math.PI / 2 - slope;
  return {
    pelvis: [
      PUSH_UP_ANKLE.x + Math.cos(slope) * ANKLE_TO_PELVIS,
      PUSH_UP_ANKLE.y + Math.sin(slope) * ANKLE_TO_PELVIS,
    ],
    spine: [
      bodyLean + 0.03,
      bodyLean + 0.07,
      bodyLean - 0.1,
      bodyLean - 0.24,
      mix(0.42, 0.1, depth),
    ],
    wrist: [0.42, 0.062, 0.27],
    elbowPoints: [-0.8, 0.42, 0.62],
    handPoints: [1, -0.13, 0.1],
    thumbSide: [0.1, 0, -1],
    ankle: [PUSH_UP_ANKLE.x, PUSH_UP_ANKLE.y, 0.075],
    kneePoints: [0.05, -1, 0.02],
    footPoints: [0.055, -0.137, 0],
    toesPoint: [1, 0.02, 0],
  };
}

const PUSH_UP_TOP = pushUp(0);
const PUSH_UP_BOTTOM = pushUp(1);

const TUCK: Pose = {
  ...STANDING,
  pelvis: [-0.13, 0.4],
  spine: [1.08, 1.28, 0.85, 0.55, 0.3],
  wrist: [0.42, 0.062, 0.26],
  elbowPoints: [-0.7, 0.3, 0.62],
  handPoints: [1, -0.13, 0.1],
  thumbSide: [0.1, 0, -1],
  ankle: [-0.03, 0.12, 0.17],
  kneePoints: [1, 0.1, 0.42],
  footPoints: [0.118, -0.088, 0.02],
  toesPoint: [1, 0, 0.1],
};

const FEET_IN_THE_AIR: Pose = {
  ...TUCK,
  pelvis: [-0.27, 0.6],
  spine: [1.34, 1.42, 1.15, 0.95, 0.38],
  ankle: [-0.6, 0.25, 0.1],
  kneePoints: [0.5, -1, 0.1],
  footPoints: [0.02, -0.147, 0],
  toesPoint: [0.8, -0.4, 0],
};

const ARMS_BACK: Pose = {
  ...STANDING,
  pelvis: [-0.23, 0.56],
  spine: [0.76, 0.72, 0.34, 0.1, -0.05],
  wrist: [-0.33, 0.74, 0.31],
  elbowPoints: [-0.5, 0.75, 0.35],
  handPoints: [-0.92, -0.38, 0],
  thumbSide: [0.34, -0.94, -0.2],
  kneePoints: [1, 0.05, 0.28],
};

const DRIVE_UP: Pose = {
  ...STANDING,
  pelvis: [-0.08, 0.78],
  spine: [0.34, 0.3, 0.1, 0, 0.15],
  wrist: [0.42, 1.04, 0.27],
  elbowPoints: [-0.5, -0.8, 0.45],
  handPoints: [0.9, 0.35, 0],
  thumbSide: [-0.35, 0.9, -0.2],
  ankle: [-0.005, 0.095, 0.17],
  footPoints: [0.13, -0.065, 0.02],
};

const TAKE_OFF: Pose = {
  ...STANDING,
  pelvis: [0.05, 1.03],
  spine: [-0.02, -0.07, -0.1, -0.14, 0.2],
  wrist: [0.27, 1.93, 0.25],
  elbowPoints: [0.55, -0.1, 0.7],
  handPoints: [0.22, 1, 0.02],
  thumbSide: [-1, 0.22, -0.2],
  ankle: [-0.01, 0.165, 0.155],
  footPoints: [0.045, -0.141, 0],
  toesPoint: [1, 0, 0.1],
};

const TOP_OF_JUMP: Pose = {
  ...STANDING,
  pelvis: [0.1, 1.4],
  spine: [-0.1, -0.26, -0.2, -0.3, 0.18],
  wrist: [-0.02, 2.37, 0.31],
  elbowPoints: [0.55, 0.1, 0.8],
  handPoints: [-0.12, 1, 0.14],
  thumbSide: [-1, -0.12, -0.2],
  ankle: [-0.36, 0.66, 0.12],
  kneePoints: [1, -0.1, 0.18],
  footPoints: [-0.1, -0.11, 0],
  toesPoint: [-0.4, -1, 0],
};

/**
 * Checked against landing-form guidance: toes first, knees and hips already
 * bent, chest slightly forward, arms swinging down and through.
 */
export const TOUCH_DOWN: Pose = {
  ...STANDING,
  pelvis: [0, 0.93],
  spine: [0.26, 0.22, 0.06, -0.02, 0.12],
  wrist: [0.44, 1.13, 0.3],
  elbowPoints: [-0.9, -0.55, 0.38],
  handPoints: [0.8, -0.6, -0.02],
  thumbSide: [0.58, 0.78, -0.2],
  ankle: [0, 0.135, 0.17],
  kneePoints: [1, 0, 0.2],
  footPoints: [0.085, -0.123, 0.02],
};

export const ABSORB: Pose = {
  ...STANDING,
  pelvis: [-0.215, 0.655],
  spine: [0.66, 0.56, 0.24, 0.02, -0.02],
  wrist: [-0.2, 0.66, 0.335],
  elbowPoints: [-0.65, 0.62, 0.42],
  handPoints: [-0.42, -0.9, 0.02],
  thumbSide: [0.88, -0.42, -0.2],
  kneePoints: [1, 0.05, 0.2],
};

const SETTLE: Pose = {
  ...ABSORB,
  pelvis: [-0.2, 0.69],
  spine: [0.6, 0.52, 0.22, 0.02, 0],
  wrist: [-0.13, 0.675, 0.34],
  handPoints: [-0.22, -0.97, 0.02],
  thumbSide: [0.95, -0.22, -0.2],
};

const STAND_UP: Pose = {
  ...STANDING,
  pelvis: [-0.095, 0.835],
  spine: [0.28, 0.25, 0.1, 0.02, 0.12],
  wrist: [0.22, 0.895, 0.265],
  elbowPoints: [-0.95, -0.15, 0.34],
  handPoints: [0.78, -0.6, -0.05],
  thumbSide: [0.58, 0.78, -0.2],
  kneePoints: [1, 0.02, 0.2],
};

/** The same pose twice in a row is a hold. */
const KEYS: readonly (readonly [at: number, pose: Pose])[] = [
  [0, READY],
  [0.1, READY],
  [0.82, SQUAT],
  [0.9, SQUAT],
  [1.42, READY],
  [1.54, READY],
  [2.24, SQUAT],
  [2.32, SQUAT],
  [2.84, READY],
  [2.92, READY],
  [3.46, TUCK],
  [3.64, FEET_IN_THE_AIR],
  [3.84, PUSH_UP_TOP],
  [3.92, PUSH_UP_TOP],
  [4.38, PUSH_UP_BOTTOM],
  [4.46, PUSH_UP_BOTTOM],
  [4.82, PUSH_UP_TOP],
  [4.9, PUSH_UP_TOP],
  [5.36, PUSH_UP_BOTTOM],
  [5.44, PUSH_UP_BOTTOM],
  [5.78, PUSH_UP_TOP],
  [5.86, PUSH_UP_TOP],
  [6.06, FEET_IN_THE_AIR],
  [6.26, TUCK],
  [6.52, ARMS_BACK],
  [6.62, ARMS_BACK],
  [6.76, DRIVE_UP],
  [6.88, TAKE_OFF],
  [7.24, TOP_OF_JUMP],
  [7.58, TOUCH_DOWN],
  [7.84, ABSORB],
  [8.04, SETTLE],
  [8.38, STAND_UP],
  [9.02, READY],
  [SET_SECONDS, READY],
];

const flatten = (pose: Pose): readonly number[] => [
  ...pose.pelvis,
  ...pose.spine,
  ...pose.wrist,
  ...pose.elbowPoints,
  ...pose.handPoints,
  ...pose.thumbSide,
  ...pose.ankle,
  ...pose.kneePoints,
  ...pose.footPoints,
  ...pose.toesPoint,
];

const VALUES = KEYS.map(([, pose]) => flatten(pose));
const TIMES = KEYS.map(([at]) => at);

/**
 * Slopes that never overshoot a key (Fritsch-Carlson), so hands and feet that
 * are planted stay exactly where they are.
 */
const SLOPES = VALUES.map((values, key) =>
  values.map((value, channel) => {
    const before = VALUES[key - 1]?.[channel];
    const after = VALUES[key + 1]?.[channel];
    const at = TIMES[key] ?? 0;
    if (before === undefined || after === undefined) {
      return 0;
    }
    const gapBefore = at - (TIMES[key - 1] ?? 0);
    const gapAfter = (TIMES[key + 1] ?? 0) - at;
    const rising = (value - before) / gapBefore;
    const next = (after - value) / gapAfter;
    if (rising * next <= 0) {
      return 0;
    }
    const weightBefore = 2 * gapAfter + gapBefore;
    const weightAfter = gapAfter + 2 * gapBefore;
    return (weightBefore + weightAfter) / (weightBefore / rising + weightAfter / next);
  }),
);

/** Time within one set, whichever set it is. */
export const withinSet = (seconds: number) =>
  ((seconds % SET_SECONDS) + SET_SECONDS) % SET_SECONDS;

function segmentAt(times: readonly number[], seconds: number): number {
  let segment = 0;
  while (segment < times.length - 2 && seconds >= (times[segment + 1] ?? Infinity)) {
    segment += 1;
  }
  return segment;
}

export function poseAt(motionSeconds: number): Pose {
  const seconds = withinSet(motionSeconds);
  const key = segmentAt(TIMES, seconds);
  const start = TIMES[key] ?? 0;
  const gap = (TIMES[key + 1] ?? SET_SECONDS) - start;
  const u = (seconds - start) / gap;
  const u2 = u * u;
  const u3 = u2 * u;
  const from = VALUES[key] ?? [];
  const to = VALUES[key + 1] ?? [];
  const slopeFrom = SLOPES[key] ?? [];
  const slopeTo = SLOPES[key + 1] ?? [];

  const channel = (index: number) =>
    (2 * u3 - 3 * u2 + 1) * (from[index] ?? 0) +
    (u3 - 2 * u2 + u) * gap * (slopeFrom[index] ?? 0) +
    (3 * u2 - 2 * u3) * (to[index] ?? 0) +
    (u3 - u2) * gap * (slopeTo[index] ?? 0);
  const vector = (index: number): Vec3 => [channel(index), channel(index + 1), channel(index + 2)];

  return {
    pelvis: [channel(0), channel(1)],
    spine: [channel(2), channel(3), channel(4), channel(5), channel(6)],
    wrist: vector(7),
    elbowPoints: vector(10),
    handPoints: vector(13),
    thumbSide: vector(16),
    ankle: vector(19),
    kneePoints: vector(22),
    footPoints: vector(25),
    toesPoint: vector(28),
  };
}

const CLOCK_STEPS_PER_SECOND = 120;
const dip = (at: number, centre: number, width: number) =>
  Math.exp(-(((at - centre) / width) ** 2));
/** Slow motion at the top of the jump, and a held breath before it. */
const playbackRate = (at: number) => 1.02 - 0.86 * dip(at, 7.22, 0.17) - 0.25 * dip(at, 6.57, 0.08);

const CLOCK: readonly number[] = (() => {
  const steps: number[] = [];
  for (let at = 0; at < SET_SECONDS; at += playbackRate(at) / CLOCK_STEPS_PER_SECOND) {
    steps.push(at);
  }
  return steps;
})();

/** How long one set takes to watch, slow motion included. */
export const LOOP_SECONDS = CLOCK.length / CLOCK_STEPS_PER_SECOND;

/** Turns seconds on screen into seconds of motion. Keeps counting up across sets. */
export function motionSecondsAt(screenSeconds: number): number {
  const set = Math.floor(screenSeconds / LOOP_SECONDS);
  const step = (screenSeconds / LOOP_SECONDS - set) * CLOCK.length;
  const index = Math.floor(step);
  const from = CLOCK[index] ?? SET_SECONDS;
  return set * SET_SECONDS + mix(from, CLOCK[index + 1] ?? SET_SECONDS, step - index);
}

export interface Impact {
  at: number;
  x: number;
  strength: number;
}

/** Each time weight meets the floor and a ring spreads from it. */
export const IMPACTS: readonly [Impact, Impact, Impact, Impact] = [
  { at: 3.46, x: 0.42, strength: 0.45 },
  { at: 3.83, x: -0.93, strength: 0.5 },
  { at: 6.26, x: 0.05, strength: 0.45 },
  { at: 7.59, x: 0.06, strength: 1.3 },
];

export interface CameraShot {
  x: number;
  y: number;
  /** Points per metre, on a 390-point-wide phone. */
  scale: number;
  turn: number;
  tilt: number;
}

const SHOTS: readonly (readonly [at: number, shot: CameraShot])[] = [
  [0, { x: 0, y: 0.84, scale: 196, turn: 0.5, tilt: 0.08 }],
  [2.7, { x: 0, y: 0.84, scale: 196, turn: 0.66, tilt: 0.08 }],
  [3.88, { x: -0.19, y: 0.46, scale: 200, turn: 0.42, tilt: 0.15 }],
  [5.7, { x: -0.18, y: 0.46, scale: 200, turn: 0.58, tilt: 0.13 }],
  [6.5, { x: 0.02, y: 0.7, scale: 194, turn: 0.78, tilt: 0.08 }],
  [6.92, { x: 0.03, y: 1.16, scale: 168, turn: 0.98, tilt: 0.04 }],
  [7.36, { x: 0.03, y: 1.25, scale: 165, turn: 1.14, tilt: 0.03 }],
  [7.8, { x: 0.02, y: 0.84, scale: 190, turn: 0.9, tilt: 0.08 }],
  [SET_SECONDS, { x: 0, y: 0.84, scale: 196, turn: 0.5, tilt: 0.08 }],
];
const SHOT_TIMES = SHOTS.map(([at]) => at);

export function cameraAt(motionSeconds: number): CameraShot {
  const seconds = withinSet(motionSeconds);
  const index = segmentAt(SHOT_TIMES, seconds);
  const from = SHOTS[index];
  const to = SHOTS[index + 1];
  if (!from || !to) {
    throw new Error(`No camera shot at ${seconds}`);
  }
  const amount = smootherstep(clamp((seconds - from[0]) / (to[0] - from[0]), 0, 1));
  const between = (key: keyof CameraShot) => mix(from[1][key], to[1][key], amount);
  return {
    x: between('x'),
    y: between('y'),
    scale: between('scale'),
    turn: between('turn'),
    tilt: between('tilt'),
  };
}

/** The still used with Reduce Motion: just short of the top of the jump. */
export const STILL_MOTION_SECONDS = 7.16;
