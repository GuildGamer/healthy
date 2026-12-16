import type { MatchStanding } from '@product/client';

/** How much a live group asks of you right now, most pressing first. */
export type GroupStake =
  | 'moved_ahead'
  | 'ends_today'
  | 'close_behind'
  | 'tied'
  | 'not_started_today'
  | 'behind'
  | 'leading'
  | 'settled_today';

export type GroupRival = {
  standing: MatchStanding;
  /** Positive when they are ahead of you, negative when you lead. */
  gap: number;
};
