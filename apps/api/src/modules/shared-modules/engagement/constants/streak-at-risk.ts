/**
 * From the evening habit slot on, an unprotected run is about to end. Quiet
 * hours start at 21:00, so this is the last push that can still save it.
 */
export const STREAK_AT_RISK_FROM_MINUTE = 19 * 60;

/** A single day is not yet a run worth warning about. */
export const STREAK_AT_RISK_MIN_DAYS = 2;
