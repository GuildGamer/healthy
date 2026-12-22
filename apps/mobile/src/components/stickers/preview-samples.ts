import type { StickerLevel, StickerState, StickerVisual } from './types';

export interface StickerPreviewSample {
  id: string;
  label: string;
  sticker: StickerVisual;
  level: StickerLevel;
  state: StickerState;
  shine?: boolean;
}

/** Every sticker state the book and the card need, for the preview screen. */
export const STICKER_PREVIEW_SAMPLES: readonly StickerPreviewSample[] = [
  {
    id: 'earned-gold',
    label: 'Earned · gold',
    sticker: { shape: 'scallop', tone: 'strength', art: 'pushups' },
    level: 3,
    state: 'earned',
  },
  {
    id: 'earned-silver',
    label: 'Earned · silver',
    sticker: { shape: 'scallop', tone: 'strength', art: 'squat' },
    level: 2,
    state: 'earned',
  },
  {
    id: 'earned-bronze',
    label: 'Earned · bronze',
    sticker: { shape: 'shield', tone: 'strength', art: 'plank' },
    level: 1,
    state: 'earned',
  },
  {
    id: 'earned-plain',
    label: 'Earned · no rim',
    sticker: { shape: 'blob', tone: 'amber', art: 'sleepy' },
    level: 0,
    state: 'earned',
  },
  {
    id: 'earned-shine',
    label: 'Earned · shine',
    sticker: { shape: 'scallop', tone: 'strength', art: 'pushups' },
    level: 3,
    state: 'earned',
    shine: true,
  },
  {
    id: 'locked',
    label: 'Locked',
    sticker: { shape: 'scallop', tone: 'strength', art: 'burpee' },
    level: 0,
    state: 'locked',
  },
  {
    id: 'locked-ladder',
    label: 'Locked · ladder',
    sticker: { shape: 'blob', tone: 'strength', art: 'jj' },
    level: 2,
    state: 'locked',
  },
  {
    id: 'hidden',
    label: 'Hidden',
    sticker: { shape: 'scallop', tone: 'amber', art: 'thumb' },
    level: 0,
    state: 'hidden',
  },
  {
    id: 'shape-round',
    label: 'Round · amber',
    sticker: { shape: 'round', tone: 'amber', art: 'thumb' },
    level: 0,
    state: 'earned',
  },
  {
    id: 'shape-blob',
    label: 'Blob · gym',
    sticker: { shape: 'blob', tone: 'gym', art: 'flex' },
    level: 0,
    state: 'earned',
  },
  {
    id: 'shape-shield',
    label: 'Shield · mobility',
    sticker: { shape: 'shield', tone: 'mobility', art: 'victory' },
    level: 0,
    state: 'earned',
  },
  {
    id: 'walk',
    label: 'Walk tone',
    sticker: { shape: 'scallop', tone: 'walk', art: 'walk' },
    level: 1,
    state: 'earned',
  },
];
