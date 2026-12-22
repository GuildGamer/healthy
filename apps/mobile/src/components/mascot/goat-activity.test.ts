import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MATCH_METRIC_LABEL } from '@/components/matches/match-metric';
import { GOAT_ACTIVITIES, isGoatActivity, WORKOUT_GUIDE } from './goat-activity';

const ASSETS = join(__dirname, '../../../assets/mascot');

describe('goat activities', () => {
  it('covers every scored activity plus the open daily streak', () => {
    const metrics = Object.keys(MATCH_METRIC_LABEL);
    expect([...GOAT_ACTIVITIES].sort()).toEqual([...metrics, 'any_daily'].sort());
  });

  it.each(GOAT_ACTIVITIES)('%s has how-to and why copy', (activity) => {
    expect(WORKOUT_GUIDE[activity].how.length).toBeGreaterThan(20);
    expect(WORKOUT_GUIDE[activity].why.length).toBeGreaterThan(20);
  });

  it.each(GOAT_ACTIVITIES)('%s has its loops and stills, kept small', (activity) => {
    for (const file of [
      `tile/${activity}.webp`,
      `tile/${activity}-still.webp`,
      `sheet/${activity}.webp`,
      `sheet/${activity}-still.webp`,
    ]) {
      const path = join(ASSETS, file);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeLessThan(400_000);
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
