import type { ImageSourcePropType } from 'react-native';

export const STICKER_ART_POSES = [
  'pushups',
  'squat',
  'plank',
  'burpee',
  'mc',
  'lunge',
  'walk',
  'jj',
  'flex',
  'thumb',
  'victory',
  'sleepy',
] as const;

export type StickerArtPose = (typeof STICKER_ART_POSES)[number];

/** Goat art framed on `STICKER_ART_FRAME`, so the figure can break the sticker edge. */
export const STICKER_ART: Record<StickerArtPose, ImageSourcePropType> = {
  pushups: require('../../../assets/mascot/sticker-art/sticker-art-pushups.webp'),
  squat: require('../../../assets/mascot/sticker-art/sticker-art-squat.webp'),
  plank: require('../../../assets/mascot/sticker-art/sticker-art-plank.webp'),
  burpee: require('../../../assets/mascot/sticker-art/sticker-art-burpee.webp'),
  mc: require('../../../assets/mascot/sticker-art/sticker-art-mc.webp'),
  lunge: require('../../../assets/mascot/sticker-art/sticker-art-lunge.webp'),
  walk: require('../../../assets/mascot/sticker-art/sticker-art-walk.webp'),
  jj: require('../../../assets/mascot/sticker-art/sticker-art-jj.webp'),
  flex: require('../../../assets/mascot/sticker-art/sticker-art-flex.webp'),
  thumb: require('../../../assets/mascot/sticker-art/sticker-art-thumb.webp'),
  victory: require('../../../assets/mascot/sticker-art/sticker-art-victory.webp'),
  sleepy: require('../../../assets/mascot/sticker-art/sticker-art-sleepy.webp'),
};
