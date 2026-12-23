import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MATCH_METRIC_LABEL } from '@/components/matches/match-metric';
import {
  GOAT_ACTIVITIES,
  isGoatActivity,
  WORKOUT_GUIDE,
  workoutStepAt,
  workoutStepsFollowLoop,
} from './goat-activity';

/** Frames in an animated WebP: one ANMF chunk each. */
function webpFrameCount(path: string): number {
  const bytes = readFileSync(path);
  let count = 0;
  for (let at = bytes.indexOf('ANMF'); at >= 0; at = bytes.indexOf('ANMF', at + 4)) {
    count += 1;
  }
  return count;
}

const ASSETS = join(__dirname, '../../../assets/mascot');

describe('goat activities', () => {
  it('covers every scored activity plus the open daily streak', () => {
    const metrics = Object.keys(MATCH_METRIC_LABEL);
    expect([...GOAT_ACTIVITIES].sort()).toEqual([...metrics, 'any_daily'].sort());
  });

  it.each(GOAT_ACTIVITIES)('%s has a why line and steps or a paragraph', (activity) => {
    const entry = WORKOUT_GUIDE[activity];
    expect(entry.why.length).toBeGreaterThan(20);
    expect(entry.counted.length).toBeGreaterThan(5);
    const steps = entry.steps ?? [];
    expect(steps.length > 0 || Boolean(entry.paragraph)).toBe(true);
    expect(steps.length).toBeLessThanOrEqual(4);
    for (const text of [
      entry.why,
      entry.tip ?? '',
      entry.paragraph ?? '',
      ...steps.map((s) => s.text),
    ]) {
      expect(text).not.toMatch(/\u2014/);
    }
  });

  it.each(GOAT_ACTIVITIES)('%s steps are timed to its own baked loop', (activity) => {
    const entry = WORKOUT_GUIDE[activity];
    expect(webpFrameCount(join(ASSETS, `sheet/${activity}.webp`))).toBe(entry.frameCount);

    if (!workoutStepsFollowLoop(entry)) {
      return;
    }

    // Every frame lights exactly one step, so the highlight never blinks off or doubles up.
    for (let frame = 0; frame < entry.frameCount; frame += 1) {
      const lit = (entry.steps ?? []).filter((step) =>
        step.frames.some(([from, to]) => frame >= from && frame <= to),
      );
      expect(lit).toHaveLength(1);
      expect(workoutStepAt(entry, frame)).not.toBeNull();
    }
  });

  it('lights push-ups in the order he moves', () => {
    const entry = WORKOUT_GUIDE.pushups;
    expect(workoutStepAt(entry, 0)).toBe(2);
    expect(workoutStepAt(entry, 5)).toBe(0);
    expect(workoutStepAt(entry, 11)).toBe(1);
  });

  it('never lights a hold or a walk', () => {
    expect(workoutStepsFollowLoop(WORKOUT_GUIDE.plank)).toBe(false);
    expect(workoutStepsFollowLoop(WORKOUT_GUIDE.walk)).toBe(false);
    expect(workoutStepAt(WORKOUT_GUIDE.plank, 4)).toBeNull();
  });

  // Baked at 3x their drawn size so lines and halftone stay sharp. The big sheet
  // loops get a larger budget; the longest (plank, 35 frames) is about 900 KB.
  it.each(GOAT_ACTIVITIES)('%s has its loops and stills, sharp and kept in budget', (activity) => {
    for (const [file, budget] of [
      [`tile/${activity}.webp`, 400_000],
      [`tile/${activity}-still.webp`, 100_000],
      [`sheet/${activity}.webp`, 1_000_000],
      [`sheet/${activity}-still.webp`, 150_000],
    ] as const) {
      const path = join(ASSETS, file);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeLessThan(budget);
    }
  });

  it.each([
    'handover/goat-handover.webp',
    'sticker-art/sticker-art-pushups.webp',
    'sticker-art/sticker-art-squat.webp',
    'sticker-art/sticker-art-plank.webp',
    'sticker-art/sticker-art-burpee.webp',
    'sticker-art/sticker-art-mc.webp',
    'sticker-art/sticker-art-lunge.webp',
    'sticker-art/sticker-art-walk.webp',
    'sticker-art/sticker-art-jj.webp',
    'sticker-art/sticker-art-flex.webp',
    'sticker-art/sticker-art-thumb.webp',
    'sticker-art/sticker-art-victory.webp',
    'sticker-art/sticker-art-sleepy.webp',
  ])('%s stays under 400 KB', (file) => {
    const path = join(ASSETS, file);
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThan(400_000);
  });

  it('knows which capture metrics have a goat', () => {
    expect(isGoatActivity('squats')).toBe(true);
    expect(isGoatActivity('walk')).toBe(true);
    expect(isGoatActivity('sleep')).toBe(false);
    expect(isGoatActivity(null)).toBe(false);
  });
});
