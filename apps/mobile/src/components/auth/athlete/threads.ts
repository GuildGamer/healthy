import { POSITION_UNITS_PER_METRE, type ThreadAnchors } from './body-mesh';
import { poseAt } from './choreography';
import { FLOATS_PER_BONE, POSE_FLOATS, solvePose } from './skeleton';
import { clamp } from './vector';

/** How many past positions each thread runs through, and how far apart they are. */
export const THREAD_SAMPLES = 84;
export const THREAD_STEP_SECONDS = 0.0085;
/** One more than a thread needs, so the oldest has faded out before it is overwritten. */
export const THREAD_SLOTS = THREAD_SAMPLES + 1;
const FLOATS_PER_POINT = 4;
const BONES_PER_POINT = 4;

/** Metres per second. Only fast hands and feet leave a thread. */
const SLOWEST_VISIBLE = 1.5;
const SPEED_RANGE = 3.6;

export interface ThreadHistory {
  /**
   * Records every sample up to this moment, handing each to `write`. After a
   * jump in time the threads start again from nothing.
   */
  advanceTo: (motionSeconds: number) => { newestSlot: number; samplesSinceNewest: number };
}

/** Where the thread points have just been, kept in a ring so each sample is worked out once. */
export function createThreadHistory(
  anchors: ThreadAnchors,
  write: (slot: number, samples: Float32Array) => void,
): ThreadHistory {
  const bones = new Float32Array(POSE_FLOATS);
  const samples = new Float32Array(anchors.count * FLOATS_PER_POINT);
  let previous = new Float32Array(anchors.count * 3);
  let current = new Float32Array(anchors.count * 3);
  let newest: number | null = null;

  function locate(sample: number, out: Float32Array): void {
    solvePose(poseAt(sample * THREAD_STEP_SECONDS), bones);
    out.fill(0);
    for (let point = 0; point < anchors.count; point += 1) {
      const at = point * 3;
      const x = (anchors.position[at] ?? 0) / POSITION_UNITS_PER_METRE;
      const y = (anchors.position[at + 1] ?? 0) / POSITION_UNITS_PER_METRE;
      const z = (anchors.position[at + 2] ?? 0) / POSITION_UNITS_PER_METRE;
      for (let slot = 0; slot < BONES_PER_POINT; slot += 1) {
        const weight = (anchors.weight[point * BONES_PER_POINT + slot] ?? 0) / 255;
        if (weight === 0) {
          continue;
        }
        const bone = (anchors.bone[point * BONES_PER_POINT + slot] ?? 0) * FLOATS_PER_BONE;
        for (let axis = 0; axis < 3; axis += 1) {
          const row = bone + axis * 4;
          out[at + axis] =
            (out[at + axis] ?? 0) +
            weight *
              ((bones[row] ?? 0) * x +
                (bones[row + 1] ?? 0) * y +
                (bones[row + 2] ?? 0) * z +
                (bones[row + 3] ?? 0));
        }
      }
    }
  }

  function record(sample: number): void {
    for (let point = 0; point < anchors.count; point += 1) {
      const from = point * 3;
      const to = point * FLOATS_PER_POINT;
      const x = current[from] ?? 0;
      const y = current[from + 1] ?? 0;
      const z = current[from + 2] ?? 0;
      const dx = x - (previous[from] ?? 0);
      const dy = y - (previous[from + 1] ?? 0);
      const dz = z - (previous[from + 2] ?? 0);
      const speed = Math.sqrt(dx * dx + dy * dy + dz * dz) / THREAD_STEP_SECONDS;
      const bright = clamp((speed - SLOWEST_VISIBLE) / SPEED_RANGE, 0, 1);
      samples[to] = x;
      samples[to + 1] = y;
      samples[to + 2] = z;
      samples[to + 3] = bright * bright * (3 - 2 * bright);
    }
    write(slotOf(sample), samples);
  }

  function startFrom(sample: number): void {
    locate(sample, current);
    previous.set(current);
    for (let past = 0; past < THREAD_SLOTS; past += 1) {
      record(sample - past);
    }
  }

  return {
    advanceTo(motionSeconds) {
      const target = Math.floor(motionSeconds / THREAD_STEP_SECONDS);
      if (newest === null || target < newest || target - newest > THREAD_SLOTS) {
        startFrom(target);
        newest = target;
      }
      while (newest < target) {
        newest += 1;
        [previous, current] = [current, previous];
        locate(newest, current);
        record(newest);
      }
      return {
        newestSlot: slotOf(newest),
        samplesSinceNewest: motionSeconds / THREAD_STEP_SECONDS - newest,
      };
    },
  };
}

const slotOf = (sample: number) => ((sample % THREAD_SLOTS) + THREAD_SLOTS) % THREAD_SLOTS;
