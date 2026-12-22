import {
  stickerDefinitionById,
  type MatchMetric,
  type StickerDefinition,
} from '@product/contract';
import type { StickerLevel, StickerState, StickerVisual } from './types';

export interface StickerPreviewSample {
  id: string;
  label: string;
  sticker: StickerVisual;
  level: StickerLevel;
  state: StickerState;
  shine?: boolean;
  contestMetric?: MatchMetric;
}

function visual(id: string): StickerVisual {
  const sticker = stickerDefinitionById(id);
  if (!sticker) {
    throw new Error(`Missing catalogue sticker ${id}`);
  }

  return visualFromDefinition(sticker);
}

function visualFromDefinition(sticker: StickerDefinition): StickerVisual {
  return { shape: sticker.shape, tone: sticker.tone, art: sticker.art };
}

/** Every sticker state the book and the card need, for the preview screen. */
export const STICKER_PREVIEW_SAMPLES: readonly StickerPreviewSample[] = [
  {
    id: 'earned-gold',
    label: 'Earned · gold',
    sticker: visual('pushup_power'),
    level: 3,
    state: 'earned',
  },
  {
    id: 'earned-silver',
    label: 'Earned · silver',
    sticker: visual('leg_day'),
    level: 2,
    state: 'earned',
  },
  {
    id: 'earned-bronze',
    label: 'Earned · bronze',
    sticker: visual('iron_plank'),
    level: 1,
    state: 'earned',
  },
  {
    id: 'earned-plain',
    label: 'Earned · no rim',
    sticker: visual('early_bird'),
    level: 0,
    state: 'earned',
  },
  {
    id: 'earned-shine',
    label: 'Earned · shine',
    sticker: visual('pushup_power'),
    level: 3,
    state: 'earned',
    shine: true,
  },
  {
    id: 'locked',
    label: 'Locked',
    sticker: visual('no_breaks'),
    level: 0,
    state: 'locked',
  },
  {
    id: 'locked-ladder',
    label: 'Locked · ladder',
    sticker: visual('star_jumper'),
    level: 2,
    state: 'locked',
  },
  {
    id: 'hidden',
    label: 'Hidden',
    sticker: visual('early_bird'),
    level: 0,
    state: 'hidden',
  },
  {
    id: 'shape-round',
    label: 'Round · amber',
    sticker: visual('first_rep'),
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-gym',
    label: 'Contest · gym',
    sticker: visual('champion'),
    contestMetric: 'squats',
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-strength',
    label: 'Contest · strength',
    sticker: visual('comeback'),
    contestMetric: 'pushups',
    level: 0,
    state: 'earned',
  },
  {
    id: 'contest-mobility',
    label: 'Contest · mobility',
    sticker: visual('first_score'),
    contestMetric: 'plank',
    level: 0,
    state: 'earned',
  },
  {
    id: 'walk',
    label: 'Walk tone',
    sticker: visual('long_way_round'),
    level: 1,
    state: 'earned',
  },
];
