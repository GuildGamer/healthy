import { STICKER_LIMITED_CATALOGUE } from '@product/contract';
import { HALFWAY_STREAK_DAYS, HEAT_CHECK_CONSECUTIVE_DAYS } from '../constants/stickers.js';
import type {
  AwardIntent,
  CameraSetHistory,
  LimitedMonthTally,
  MatchSettledHistory,
  StreakHistory,
} from '../types/sticker-award.js';
import { grantOnce } from './held.js';

export function limitedCameraAwards(history: CameraSetHistory): AwardIntent[] {
  return limitedAwardsForMonth(history.held, history.month, 'camera');
}

export function limitedSettleAwards(history: MatchSettledHistory): AwardIntent[] {
  return limitedAwardsForMonth(history.held, history.month, 'settle');
}

export function limitedStreakAwards(history: StreakHistory, tally: LimitedMonthTally): AwardIntent[] {
  if (history.month !== tally.month) {
    return [];
  }

  return limitedAwardsForMonth(history.held, tally, 'streak', history.currentStreakDays);
}

function limitedAwardsForMonth(
  held: CameraSetHistory['held'],
  tally: LimitedMonthTally,
  trigger: 'camera' | 'settle' | 'streak',
  streakDays = 0,
): AwardIntent[] {
  const awards: AwardIntent[] = [];

  for (const sticker of STICKER_LIMITED_CATALOGUE) {
    if (sticker.month !== tally.month) {
      continue;
    }

    if (!limitedEarned(sticker.id, tally, trigger, streakDays)) {
      continue;
    }

    const intent = grantOnce(held, sticker.id);
    if (intent) {
      awards.push(intent);
    }
  }

  return awards;
}

function limitedEarned(
  stickerId: string,
  tally: LimitedMonthTally,
  trigger: 'camera' | 'settle' | 'streak',
  streakDays: number,
): boolean {
  switch (stickerId) {
    case 'burpee_october_2026':
    case 'burpee_october_2027':
      return trigger === 'camera' && tally.burpees >= 500;
    case 'no_skip_november_2026':
    case 'no_skip_november_2027':
      return trigger === 'camera' && tally.setDaysInMonth >= tally.daysInMonth;
    case 'december_100_2026':
    case 'december_100_2027':
      return trigger === 'camera' && tally.pushupsOnDay >= 100;
    case 'fresh_start_2027':
      return trigger === 'camera' && tally.setCount >= 20;
    case 'heart_work_2027':
      return trigger === 'camera' && tally.playDayCount >= 14;
    case 'march_on_2027':
      return trigger === 'camera' && tally.walkMeters >= 50_000;
    case 'core_april_2027':
      return trigger === 'camera' && tally.sitUps >= 1_000;
    case 'squad_may_2027':
      return trigger === 'settle' && tally.contestsFinished >= 3;
    case 'halfway_2027':
      return trigger === 'streak' && streakDays >= HALFWAY_STREAK_DAYS;
    case 'heat_check_2027':
      return trigger === 'camera' && tally.consecutiveSetDays >= HEAT_CHECK_CONSECUTIVE_DAYS;
    case 'plank_august_2027':
      return trigger === 'camera' && tally.plankSeconds >= 30 * 60;
    case 'back_at_it_2027':
      return trigger === 'camera' && tally.setCount >= 25;
    default:
      return false;
  }
}
