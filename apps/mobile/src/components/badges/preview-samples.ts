import { badgeDefinitionById, type MatchMetric, type BadgeDefinition } from '@product/contract';
import type { BadgeLevel, BadgeState, BadgeVisual } from './types';

export interface BadgePreviewSample {
  id: string;
  label: string;
  badge: BadgeVisual;
  level: BadgeLevel;
  state: BadgeState;
  shine?: boolean;
  contestMetric?: MatchMetric;
}

function visual(id: string): BadgeVisual {
  const badge = badgeDefinitionById(id);
  if (!badge) {
    throw new Error(`Missing catalogue badge ${id}`);
  }

  return visualFromDefinition(badge);
}

function visualFromDefinition(badge: BadgeDefinition): BadgeVisual {
  return { shape: badge.shape, tone: badge.tone, art: badge.art };
}

/** Every badge state the book and the card need, for the preview screen. */
export const BADGE_PREVIEW_SAMPLES: readonly BadgePreviewSample[] = [
  {
    id: 'earned-gold',
    label: 'Earned · gold',
    badge: visual('pushup_power'),
    level: 3,
    state: 'earned',
  },
  {
    id: 'earned-silver',
    label: 'Earned · silver',
    badge: visual('leg_day'),
    level: 2,
    state: 'earned',
  },
  {
    id: 'earned-bronze',
    label: 'Earned · bronze',
    badge: visual('iron_plank'),
    level: 1,
    state: 'earned',
  },
  {
    id: 'earned-plain',
    label: 'Earned · no rim',
    badge: visual('early_bird'),
    level: 0,
    state: 'earned',
  },
  {
    id: 'earned-shine',
    label: 'Earned · shine',
    badge: visual('pushup_power'),
    level: 3,
    state: 'earned',
    shine: true,
  },
  {
    id: 'locked',
    label: 'Locked',
    badge: visual('no_breaks'),
    level: 0,
    state: 'locked',
  },
  {
    id: 'locked-ladder',
    label: 'Locked · ladder',
    badge: visual('star_jumper'),
    level: 2,
    state: 'locked',
  },
  {
    id: 'hidden',
    label: 'Hidden',
    badge: visual('early_bird'),
    level: 0,
    state: 'hidden',
  },
  {
    id: 'shape-round',
    label: 'Round · amber',
    badge: visual('first_rep'),
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-gym',
    label: 'Contest · gym',
    badge: visual('champion'),
    contestMetric: 'squats',
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-strength',
    label: 'Contest · strength',
    badge: visual('comeback'),
    contestMetric: 'pushups',
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-mobility',
    label: 'Contest · mobility',
    badge: visual('first_score'),
    contestMetric: 'plank',
    level: 0,
    state: 'earned',
  },
  {
    id: 'walk',
    label: 'Walk tone',
    badge: visual('long_way_round'),
    level: 1,
    state: 'earned',
  },
];
