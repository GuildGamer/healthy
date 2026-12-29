import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MATCH_METRIC_LABEL } from '@/components/matches/match-metric';
import { GOAT_ACTIVITIES, isGoatActivity, WORKOUT_GUIDE } from './goat-activity';

/** How long one pass of an animated WebP takes, from the time in each frame's header. */
function webpLoopMs(path: string): number {
  const bytes = readFileSync(path);
  let total = 0;
  for (let at = bytes.indexOf('ANMF'); at >= 0; at = bytes.indexOf('ANMF', at + 4)) {
    total += bytes.readUIntLE(at + 20, 3);
  }
  return total;
}

const ASSETS = join(__dirname, '../../../assets/mascot');
// Any daily challenge is not a move: an icon stands in for it.
const MOVES = GOAT_ACTIVITIES.filter((activity) => activity !== 'any_daily');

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
    for (const text of [entry.why, entry.tip ?? '', entry.paragraph ?? '', ...steps]) {
      expect(text).not.toMatch(/\u2014/);
    }
  });

  it.each(MOVES)('%s moves as fast in the sheet as on its tile', (activity) => {
    const sheet = webpLoopMs(join(ASSETS, `sheet/${activity}.webp`));
    const tile = webpLoopMs(join(ASSETS, `tile/${activity}.webp`));

    expect(Math.abs(sheet - tile)).toBeLessThan(100);
  });

  // Baked at 3x their drawn size so edges stay sharp, within a size budget.
  it.each(MOVES)('%s has its loops and stills, sharp and kept in budget', (activity) => {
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
