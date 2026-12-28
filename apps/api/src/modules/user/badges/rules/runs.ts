import { badgeDefinitionById } from '@product/contract';
import { YEAR_ONE_STREAK_DAYS } from '../constants/badges.js';
import type { AwardIntent, StreakHistory } from '../types/badge-award.js';
import { grantOnce } from './held.js';
import { ladderIntent } from './ladder.js';

export function runsAwards(history: StreakHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];
  const amounts = [
    { badgeId: 'on_a_run', amount: history.currentStreakWeeks },
    { badgeId: 'long_game', amount: history.activeDayCount },
  ];

  for (const { badgeId, amount } of amounts) {
    const levels = badgeDefinitionById(badgeId)?.levels;
    const intent = levels ? ladderIntent(badgeId, levels.thresholds, amount, history.held) : null;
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
