import type { AwardIntent, HeldById } from '../types/sticker-award.js';
import { STICKER_ONCE_LEVEL } from '../constants/stickers.js';

export function heldLevel(held: HeldById, stickerId: string): number {
  return held.get(stickerId)?.level ?? 0;
}

export function alreadyHeld(held: HeldById, stickerId: string): boolean {
  return held.has(stickerId);
}

export function onceIntent(stickerId: string): AwardIntent {
  return {
    stickerId,
    persistLevel: STICKER_ONCE_LEVEL,
    eventLevels: [STICKER_ONCE_LEVEL],
    announceLevel: STICKER_ONCE_LEVEL,
    incrementCount: false,
  };
}

export function repeatableIntent(stickerId: string, alreadyOwns: boolean): AwardIntent {
  return {
    stickerId,
    persistLevel: STICKER_ONCE_LEVEL,
    eventLevels: [STICKER_ONCE_LEVEL],
    announceLevel: STICKER_ONCE_LEVEL,
    incrementCount: alreadyOwns,
  };
}

export function grantOnce(held: HeldById, stickerId: string): AwardIntent | null {
  if (alreadyHeld(held, stickerId)) {
    return null;
  }

  return onceIntent(stickerId);
}
