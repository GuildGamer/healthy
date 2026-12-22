import { stickerDefinitionById } from '@product/contract';
import { YEAR_ONE_STREAK_DAYS } from '../constants/stickers.js';
import type { AwardIntent, StreakHistory } from '../types/sticker-award.js';
import { grantOnce } from './held.js';
import { ladderIntent } from './ladder.js';

export function runsAwards(history: StreakHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];
  const onARun = stickerDefinitionById('on_a_run');

  if (onARun?.levels) {
    const intent = ladderIntent(
      'on_a_run',
      onARun.levels.thresholds,
      history.currentStreakDays,
      history.held,
    );
    if (intent) {
      awards.push(intent);
    }
  }

  if (history.currentStreakDays >= YEAR_ONE_STREAK_DAYS) {
    const yearOne = grantOnce(history.held, 'year_one');
    if (yearOne) {
      awards.push(yearOne);
    }
  }

  return awards;
}
