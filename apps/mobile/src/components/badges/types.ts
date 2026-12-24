import type { MatchMetric, BadgeArt, BadgeShape, BadgeTone } from '@product/contract';

/** 0 is not a ladder; 1 bronze, 2 silver, 3 gold. */
export type BadgeLevel = 0 | 1 | 2 | 3;

export type BadgeRim = 'bronze' | 'silver' | 'gold';

export type BadgeState = 'earned' | 'locked' | 'hidden';

/** The catalogue fields the badge draws. */
export interface BadgeVisual {
  shape: BadgeShape;
  tone: BadgeTone;
  art: BadgeArt;
}

export type { MatchMetric, BadgeArt, BadgeShape, BadgeTone };
