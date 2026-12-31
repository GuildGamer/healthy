import { BEAT_MS } from '@product/brand';
import {
  BADGE_LANDS_MS,
  badgePose,
  blockOffset,
  facePose,
  joltOffset,
  leapPose,
  podiumTimes,
  shakeOffset,
  slamPose,
  tossPose,
  track,
} from './landing-motion';

describe('track', () => {
  const keys = [
    [100, 0, 'falling'],
    [200, 10],
    [300, 0],
  ] as const;

  it('holds before and after, and eases between', () => {
    expect(track(0, keys)).toBe(0);
    expect(track(150, keys)).toBe(2.5);
    expect(track(250, keys)).toBe(5);
    expect(track(999, keys)).toBe(0);
  });
});

describe('podium landing', () => {
  it('stops every block on a beat, the winner last', () => {
    const trio = podiumTimes(5);
    expect(trio.start[3] + 375).toBe(BEAT_MS);
    expect(trio.start[2] + 375).toBe(BEAT_MS * 2);
    expect(trio.hit).toBe(BEAT_MS * 4);
    expect(trio.land - trio.hit).toBe(BEAT_MS);
  });

  it('does not keep two people waiting for a third', () => {
    const duo = podiumTimes(2);
    expect(duo.start[2] + 375).toBe(BEAT_MS);
    expect(duo.hit).toBe(BEAT_MS * 3);
  });

  it('starts out of sight, passes its height, and ends exactly on it', () => {
    expect(blockOffset(0, 1, 600)).toBe(600);
    expect(blockOffset(469, 1, 600)).toBe(0);
    expect(blockOffset(559, 1, 600)).toBe(-20);
    expect(blockOffset(5000, 1, 600)).toBe(0);
  });

  it('leaves everything where it belongs once it is over', () => {
    const rest = { y: 0, scaleX: 1, scaleY: 1 };
    expect(tossPose(5000, 90, 469, 720)).toEqual({ ...rest, spin: 720 });
    expect(leapPose(5000, 938)).toEqual({ ...rest, spin: 0 });
    expect(joltOffset(5000)).toBe(0);
    expect(shakeOffset(5000)).toBe(0);
    expect(slamPose(5000)).toEqual({ scale: 1, opacity: 1 });
  });
});

describe('face to badge', () => {
  it('swaps edge-on, so one is never seen turning into the other', () => {
    expect(facePose(449).opacity).toBe(1);
    expect(Math.abs(Math.cos((facePose(449.9).spin * Math.PI) / 180))).toBeLessThan(0.02);
    expect(badgePose(450)).toMatchObject({ opacity: 1, spin: -90 });
    expect(facePose(450).opacity).toBe(0);
  });

  it('lands facing you', () => {
    expect(badgePose(BADGE_LANDS_MS)).toMatchObject({ y: 0, spin: 360 });
    expect(badgePose(5000)).toMatchObject({ y: 0, scale: 1, spin: 360 });
  });
});
