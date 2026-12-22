/** Early bird: a set that starts before 6:00 in the member's zone. */
export const EARLY_BIRD_BEFORE_MINUTE = 6 * 60;

/** After dark: a set that starts at or after 22:00 in the member's zone. */
export const AFTER_DARK_AFTER_MINUTE = 22 * 60;

/** Squad up: the host's contest has this many accepted members. */
export const SQUAD_UP_MIN_ACCEPTED = 3;

/** Last-minute: first place taken inside this window and held to the end. */
export const LAST_MINUTE_WINDOW_MS = 60 * 60 * 1000;

/** Giant slayer: the beaten member's best is at least this many times the winner's. */
export const GIANT_SLAYER_BEST_MULTIPLIER = 2;

/** Perfect week: the whole daily deck, this many days running. */
export const PERFECT_WEEK_DAYS = 7;

/** Year one: unbroken streak length. */
export const YEAR_ONE_STREAK_DAYS = 365;

/** Halfway limited: a 30-day run ending in June. */
export const HALFWAY_STREAK_DAYS = 30;

/** Heat check: consecutive set days inside July. */
export const HEAT_CHECK_CONSECUTIVE_DAYS = 10;

/** Active members for rarity: played in this many days. */
export const RARITY_ACTIVE_WINDOW_DAYS = 30;

/** Ladder levels stored on `StickerAward.level`. */
export const STICKER_LADDER_BRONZE = 1;
export const STICKER_LADDER_SILVER = 2;
export const STICKER_LADDER_GOLD = 3;

/** Non-ladder stickers persist level 0. */
export const STICKER_ONCE_LEVEL = 0;
