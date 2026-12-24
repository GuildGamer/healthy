import type { BadgeGroup, BadgeLevels, MatchMetric } from '@product/contract';

/** 0 is not a ladder; 1 bronze, 2 silver, 3 gold. */
export type BadgeLevel = 0 | 1 | 2 | 3;

export type BadgeRim = 'bronze' | 'silver' | 'gold';

export type BadgeState = 'earned' | 'locked' | 'hidden';

/** The catalogue fields the badge draws. */
export interface BadgeVisual {
  id: string;
  group: BadgeGroup;
  levels: BadgeLevels | null;
}

export type { BadgeGroup, BadgeLevels, MatchMetric };

/** The fields a badge draws, picked from its catalogue entry. */
export function visualOf(badge: BadgeVisual): BadgeVisual {
  return { id: badge.id, group: badge.group, levels: badge.levels };
}
