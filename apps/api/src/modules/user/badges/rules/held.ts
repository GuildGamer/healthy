import type { AwardIntent, HeldById } from '../types/badge-award.js';
import { BADGE_ONCE_LEVEL } from '../constants/badges.js';

export function heldLevel(held: HeldById, badgeId: string): number {
  return held.get(badgeId)?.level ?? 0;
}

export function alreadyHeld(held: HeldById, badgeId: string): boolean {
  return held.has(badgeId);
}

export function onceIntent(badgeId: string): AwardIntent {
  return {
    badgeId,
    persistLevel: BADGE_ONCE_LEVEL,
    eventLevels: [BADGE_ONCE_LEVEL],
    announceLevel: BADGE_ONCE_LEVEL,
    incrementCount: false,
  };
}

export function repeatableIntent(badgeId: string, alreadyOwns: boolean): AwardIntent {
  return {
    badgeId,
    persistLevel: BADGE_ONCE_LEVEL,
    eventLevels: [BADGE_ONCE_LEVEL],
    announceLevel: BADGE_ONCE_LEVEL,
    incrementCount: alreadyOwns,
  };
}

export function grantOnce(held: HeldById, badgeId: string): AwardIntent | null {
  if (alreadyHeld(held, badgeId)) {
    return null;
  }

  return onceIntent(badgeId);
}
