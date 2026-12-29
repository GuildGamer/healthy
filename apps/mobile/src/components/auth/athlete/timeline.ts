import { motionSecondsAt } from './choreography';
import { smootherstep } from './vector';

/** Dust gathers and he forms, feet first. */
export const ARRIVE_SECONDS = 1.9;
/** He breaks into dust and drifts off. */
export const LEAVE_SECONDS = 0.95;
const ARRIVE_FADE_SECONDS = 0.7;
const LEAVE_FADE_DELAY_SECONDS = 0.35;
const LEAVE_FADE_SECONDS = 0.6;
/** He keeps drifting, slowly, in the pose he was caught in. */
const LEAVE_MOTION_RATE = 0.12;

export interface AthleteMoment {
  motionSeconds: number;
  /** 0 is solid, 1 is dust. Never above 0 during the set itself. */
  dust: number;
  /** Drives the drift of the dust. */
  driftSeconds: number;
  opacity: number;
}

type Phase =
  | { name: 'arriving-or-training'; since: number }
  | { name: 'leaving'; since: number; from: AthleteMoment }
  | { name: 'gone' };

export interface AthleteTimeline {
  /** The moment to draw, or null when there is nothing on screen. */
  momentAt: (nowMs: number, isPresent: boolean) => AthleteMoment | null;
}

/**
 * He arrives out of dust, trains for as long as the screen is open, and
 * leaves as dust from whatever pose he is in. Called back, he finishes
 * leaving, then arrives again.
 */
export function createAthleteTimeline(): AthleteTimeline {
  let phase: Phase = { name: 'gone' };
  let last: AthleteMoment = { motionSeconds: 0, dust: 1, driftSeconds: 0, opacity: 0 };

  function present(sinceMs: number, nowMs: number): AthleteMoment {
    const seconds = (nowMs - sinceMs) / 1000;
    if (seconds >= ARRIVE_SECONDS) {
      return {
        motionSeconds: motionSecondsAt(seconds - ARRIVE_SECONDS),
        dust: 0,
        driftSeconds: seconds,
        opacity: 1,
      };
    }
    return {
      motionSeconds: 0,
      dust: 1 - smootherstep(seconds / ARRIVE_SECONDS),
      driftSeconds: seconds,
      opacity: smootherstep(seconds / ARRIVE_FADE_SECONDS),
    };
  }

  function depart(sinceMs: number, from: AthleteMoment, nowMs: number): AthleteMoment {
    const seconds = (nowMs - sinceMs) / 1000;
    const loosened = smootherstep(seconds / LEAVE_SECONDS);
    const faded = smootherstep((seconds - LEAVE_FADE_DELAY_SECONDS) / LEAVE_FADE_SECONDS);
    return {
      motionSeconds: from.motionSeconds + seconds * LEAVE_MOTION_RATE,
      dust: from.dust + (1 - from.dust) * loosened,
      driftSeconds: from.driftSeconds + seconds,
      opacity: from.opacity * (1 - faded),
    };
  }

  return {
    momentAt(nowMs, isPresent) {
      if (phase.name === 'gone') {
        if (!isPresent) {
          return null;
        }
        phase = { name: 'arriving-or-training', since: nowMs };
      }
      if (phase.name === 'arriving-or-training' && !isPresent) {
        phase = { name: 'leaving', since: nowMs, from: last };
      }
      if (phase.name === 'leaving') {
        if (nowMs - phase.since < LEAVE_SECONDS * 1000) {
          return depart(phase.since, phase.from, nowMs);
        }
        if (!isPresent) {
          phase = { name: 'gone' };
          return null;
        }
        phase = { name: 'arriving-or-training', since: nowMs };
      }

      last = present(phase.since, nowMs);
      return last;
    },
  };
}
