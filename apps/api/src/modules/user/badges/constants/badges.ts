/** Early bird: a set that starts before 6:00 in the member's zone. */
export const EARLY_BIRD_BEFORE_MINUTE = 6 * 60;

/** Early bird and After dark: how many such sets it takes. */
export const HOUR_SET_COUNT = 10;

/** After dark: a set that starts at or after 22:00 in the member's zone. */
export const AFTER_DARK_AFTER_MINUTE = 22 * 60;

/** Squad up: the host's contest ends with this many members on the board. */
export const SQUAD_UP_MIN_FINISHED = 5;

/** Champion and Biggest day only count in contests at least this big. */
export const CONTEST_HONOR_MIN_PEOPLE = 4;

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

/** Ladder levels stored on `BadgeAward.level`. */
export const BADGE_LADDER_BRONZE = 1;
export const BADGE_LADDER_SILVER = 2;
export const BADGE_LADDER_GOLD = 3;

/** Non-ladder badges persist level 0. */
export const BADGE_ONCE_LEVEL = 0;
