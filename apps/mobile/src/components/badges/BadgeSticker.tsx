import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Badge } from './Badge';
import {
  BADGE_STICKER_ASPECT,
  BADGE_STICKER_GROW,
  BADGE_STICKER_SHADOW_PAD,
  BADGE_STICKER_SHADOW_TAIL,
  badgeStickerSilhouetteSvg,
} from './badge-svg';
import type { BadgeLevel, BadgeVisual } from './types';

const SILHOUETTE = badgeStickerSilhouetteSvg();
const STICKER_VIEW_WIDTH = 100 + BADGE_STICKER_GROW * 2;
const STICKER_VIEW_HEIGHT = 106 + BADGE_STICKER_GROW * 2;

interface BadgeStickerProps {
  badge: BadgeVisual;
  level: BadgeLevel;
  size: number;
  tilt?: string;
}

/** Share-image badge: white die-cut edge, no number, no ground, no shine. */
export function BadgeSticker({ badge, level, size, tilt }: BadgeStickerProps) {
  const height = size / BADGE_STICKER_ASPECT;
  const shadowWidth =
    size * ((STICKER_VIEW_WIDTH + BADGE_STICKER_SHADOW_PAD * 2) / STICKER_VIEW_WIDTH);
  const shadowHeight =
    height *
    ((STICKER_VIEW_HEIGHT + BADGE_STICKER_SHADOW_PAD * 2 + BADGE_STICKER_SHADOW_TAIL) /
      STICKER_VIEW_HEIGHT);
  const shadowLeft = -size * (BADGE_STICKER_SHADOW_PAD / STICKER_VIEW_WIDTH);
  const shadowTop = -height * (BADGE_STICKER_SHADOW_PAD / STICKER_VIEW_HEIGHT);

  return (
    <View
      style={[
        styles.wrap,
        { width: size, height },
        tilt ? { transform: [{ rotate: tilt }] } : null,
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.shadow,
          { width: shadowWidth, height: shadowHeight, left: shadowLeft, top: shadowTop },
        ]}
      >
        <SvgXml height={shadowHeight} width={shadowWidth} xml={SILHOUETTE} />
      </View>
      <Badge badge={badge} level={level} size={size} state="earned" sticker />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'visible',
  },
  shadow: {
    position: 'absolute',
  },
});
