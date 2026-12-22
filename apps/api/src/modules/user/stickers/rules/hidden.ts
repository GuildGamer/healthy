import { localMinuteOfDay } from '../../../../shared/utils/day-key.js';
import {
  AFTER_DARK_AFTER_MINUTE,
  EARLY_BIRD_BEFORE_MINUTE,
  PERFECT_WEEK_DAYS,
} from '../constants/stickers.js';
import type {
  AwardIntent,
  CameraSetFact,
  CameraSetHistory,
  DeckDayHistory,
  MatchSettledHistory,
} from '../types/sticker-award.js';
import { isCountedSet, strengthAmount } from './amount.js';
import { grantOnce } from './held.js';

export function hiddenCameraAwards(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  if (!isCountedSet(fact.source, fact.metric)) {
    return [];
  }

  const awards: AwardIntent[] = [];
  const minute = localMinuteOfDay(history.timeZone, fact.occurredAt);

  if (minute < EARLY_BIRD_BEFORE_MINUTE) {
    const earlyBird = grantOnce(history.held, 'early_bird');
    if (earlyBird) {
      awards.push(earlyBird);
    }
  }

  if (minute >= AFTER_DARK_AFTER_MINUTE) {
    const afterDark = grantOnce(history.held, 'after_dark');
    if (afterDark) {
      awards.push(afterDark);
    }
  }

  if (isNewPersonalBest(fact, history) && history.personalBestMetricsToday.size >= 2) {
    const doubleUp = grantOnce(history.held, 'double_up');
    if (doubleUp) {
      awards.push(doubleUp);
    }
  }

  return awards;
}

export function hiddenSettleAwards(history: MatchSettledHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];

  if (history.giantSlayer) {
    const giantSlayer = grantOnce(history.held, 'giant_slayer');
    if (giantSlayer) {
      awards.push(giantSlayer);
    }
  }

  if (history.runItBack) {
    const runItBack = grantOnce(history.held, 'run_it_back');
    if (runItBack) {
      awards.push(runItBack);
    }
  }

  return awards;
}

export function perfectWeekAwards(history: DeckDayHistory): AwardIntent[] {
  if (history.consecutiveClearedDays < PERFECT_WEEK_DAYS) {
    return [];
  }

  const intent = grantOnce(history.held, 'perfect_week');
  return intent ? [intent] : [];
}

function isNewPersonalBest(fact: CameraSetFact, history: CameraSetHistory): boolean {
  const amount = strengthAmount(fact);
  if (amount === null || amount <= 0) {
    return false;
  }

  const previousBest = history.previousBestByMetric.get(fact.metric) ?? 0;
  return amount > previousBest;
}
