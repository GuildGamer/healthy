/** How far back an active day still says something about what you usually do. */
export const TARGET_HISTORY_DAYS = 28;
/** Fewer active days than this is a guess, so the number keeps learning day by day. */
export const TARGET_MIN_ACTIVE_DAYS = 3;
/** A bit under your usual day, so an ordinary day gets there. */
export const TARGET_SHARE_OF_USUAL = 0.9;
/** How far down a week's order still counts as its podium. */
export const WEEK_PODIUM_PLACES = 3;
/** The most a number may ease off from one week to the next. */
export const TARGET_MAX_WEEKLY_DROP = 0.1;
