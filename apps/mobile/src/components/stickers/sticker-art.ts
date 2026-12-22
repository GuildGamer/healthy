import type { StickerArt } from '@product/contract';
import type { ImageSourcePropType } from 'react-native';

/** Goat art framed on `STICKER_ART_FRAME`, so the figure can break the sticker edge. */
export const STICKER_ART: Record<StickerArt, ImageSourcePropType> = {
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
