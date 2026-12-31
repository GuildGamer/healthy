import { BEAT_MS } from '@product/brand';

/** How a value travels to the next key: evenly, slowing as gravity slows it, or falling. */
type Travel = 'even' | 'slowing' | 'falling';
export type MotionKey = readonly [atMs: number, value: number, travel?: Travel];

/** The value at `ms` along a list of keys. Before the first and after the last it holds. */
export function track(ms: number, keys: readonly MotionKey[]): number {
  'worklet';
  const first = keys[0];
  if (!first) {
    return 0;
  }
  if (ms <= first[0]) {
    return first[1];
  }

  for (let index = 1; index < keys.length; index += 1) {
    const from = keys[index - 1]!;
    const to = keys[index]!;
    if (ms < to[0]) {
      const p = (ms - from[0]) / (to[0] - from[0]);
      const travel = from[2] ?? 'even';
      const eased = travel === 'slowing' ? 1 - (1 - p) * (1 - p) : travel === 'falling' ? p * p : p;
      return from[1] + (to[1] - from[1]) * eased;
    }
  }
  return keys[keys.length - 1]![1];
}

/** When each block stops. The winner is held back a beat, then hits hardest. */
export type PodiumTimes = {
  start: Readonly<Record<1 | 2 | 3, number>>;
  /** The winner's block stops: headline, sound, first burst. */
  hit: number;
  /** The winner lands back on it: the second burst. */
  land: number;
};

const RISE_MS = 375;
const WINNER_RISE_MS = 469;

export function podiumTimes(people: number): PodiumTimes {
  const hit = BEAT_MS * (people > 2 ? 4 : 3);
  return {
    start: {
      1: hit - WINNER_RISE_MS,
      2: BEAT_MS * (people > 2 ? 2 : 1) - RISE_MS,
      3: BEAT_MS - RISE_MS,
    },
    hit,
    land: hit + BEAT_MS,
  };
}

/** A block shoots up, runs a little past its height, and settles. 1 is out of sight, 0 is up. */
export function riseMs(place: 1 | 2 | 3): number {
  'worklet';
  return place === 1 ? WINNER_RISE_MS : RISE_MS;
}

export function blockOffset(sinceStart: number, place: 1 | 2 | 3, drop: number): number {
  'worklet';
  const up = riseMs(place);
  const past = place === 1 ? 20 : 13;
  return track(sinceStart, [
    [0, drop, 'falling'],
    [up, 0, 'slowing'],
    [up + 90, -past, 'falling'],
    [up + 190, past * 0.28],
    [up + 280, 0],
  ]);
}

/** The winner landing knocks the other blocks down a touch. */
export function joltOffset(sinceHit: number): number {
  'worklet';
  return track(sinceHit, [
    [0, 0, 'slowing'],
    [118, 11, 'falling'],
    [260, -4],
    [420, 0],
  ]);
}

/** The whole stage takes the hit. */
export function shakeOffset(sinceHit: number): number {
  'worklet';
  return track(sinceHit, [
    [0, 0],
    [68, 7],
    [163, -4],
    [252, 2],
    [340, 0],
  ]);
}

export type TossPose = { y: number; scaleX: number; scaleY: number; spin: number };

/** Thrown off a block that stopped short, and squashed as they land back on it. */
export function tossPose(
  sinceThrow: number,
  height: number,
  airMs: number,
  spin: number = 0,
): TossPose {
  'worklet';
  const top = airMs / 2;
  const bounce = airMs * 1.14;
  const end = airMs * 1.28;
  return {
    y: track(sinceThrow, [
      [0, 0, 'slowing'],
      [top, -height, 'falling'],
      [airMs, 5],
      [bounce, -5],
      [end, 0],
    ]),
    scaleX: track(sinceThrow, [
      [0, 1],
      [top, 0.97, 'falling'],
      [airMs, 1.16],
      [bounce, 0.96],
      [end, 1],
    ]),
    scaleY: track(sinceThrow, [
      [0, 1],
      [top, 1.04, 'falling'],
      [airMs, 0.82],
      [bounce, 1.05],
      [end, 1],
    ]),
    spin: track(sinceThrow, [
      [0, 0],
      [airMs, spin],
    ]),
  };
}

/** Your own hop as the stage moves: a crouch, a jump, and a landing under the headline. */
export function leapPose(sinceTap: number, moveMs: number): TossPose {
  'worklet';
  const crouch = moveMs * 0.13;
  const top = moveMs * 0.56;
  const down = moveMs * 0.96;
  const bounce = moveMs * 1.05;
  const end = moveMs * 1.12;
  return {
    y: track(sinceTap, [
      [0, 0, 'falling'],
      [crouch, 5, 'slowing'],
      [top, -52, 'falling'],
      [down, 5],
      [bounce, -4],
      [end, 0],
    ]),
    scaleX: track(sinceTap, [
      [0, 1],
      [crouch, 1.1],
      [top, 0.97, 'falling'],
      [down, 1.13],
      [bounce, 0.98],
      [end, 1],
    ]),
    scaleY: track(sinceTap, [
      [0, 1],
      [crouch, 0.88],
      [top, 1.04, 'falling'],
      [down, 0.85],
      [bounce, 1.03],
      [end, 1],
    ]),
    spin: 0,
  };
}

/** How long a headline takes to come down onto the page, from first sight to contact. */
export const SLAM_CONTACT_MS = 220;

export function slamPose(sinceStart: number): { scale: number; opacity: number } {
  'worklet';
  return {
    scale: track(sinceStart, [
      [0, 1.7, 'falling'],
      [SLAM_CONTACT_MS, 0.95],
      [312, 1.025],
      [400, 1],
    ]),
    opacity: track(sinceStart, [
      [0, 0, 'falling'],
      [SLAM_CONTACT_MS, 1],
    ]),
  };
}

/** A quiet line follows its headline in. */
export function followPose(sinceStart: number): { y: number; opacity: number } {
  'worklet';
  return {
    y: track(sinceStart, [
      [0, 12, 'slowing'],
      [420, 0],
    ]),
    opacity: track(sinceStart, [
      [0, 0, 'slowing'],
      [420, 1],
    ]),
  };
}

/** Your face leaves the block here, and comes round again as the badge. */
const SWAP_MS = 450;
/** The badge touches down as your block finishes filling the page. */
export const BADGE_LANDS_MS = 938;

export type CoinPose = { y: number; scale: number; squash: number; spin: number; opacity: number };

/** `y` is how much of the way from the block to the top of the flip has been covered. */
export function facePose(sinceTap: number): CoinPose {
  'worklet';
  const crouch = 131;
  return {
    y: track(sinceTap, [
      [0, 0],
      [crouch, -0.05, 'slowing'],
      [SWAP_MS, 1],
    ]),
    scale: track(sinceTap, [
      [0, 1],
      [crouch, 1.05],
      [SWAP_MS, 1.25],
    ]),
    squash: track(sinceTap, [
      [0, 1],
      [crouch, 0.86],
      [crouch + 80, 1],
    ]),
    spin: track(sinceTap, [
      [crouch, 0],
      [SWAP_MS, 450],
    ]),
    opacity: sinceTap < SWAP_MS ? 1 : 0,
  };
}

/** `y` is points above where the badge comes to rest. */
export function badgePose(sinceTap: number): CoinPose {
  'worklet';
  return {
    y: track(sinceTap, [
      [SWAP_MS, -54, 'slowing'],
      [643, -84, 'falling'],
      [BADGE_LANDS_MS, 0],
    ]),
    scale: track(sinceTap, [
      [SWAP_MS, 0.5],
      [643, 0.86],
      [BADGE_LANDS_MS, 1.08],
      [1045, 0.94],
      [1179, 1.025],
      [1340, 1],
    ]),
    squash: 1,
    spin: track(sinceTap, [
      [SWAP_MS, -90],
      [643, 180],
      [BADGE_LANDS_MS, 360],
    ]),
    opacity: sinceTap < SWAP_MS ? 0 : 1,
  };
}
