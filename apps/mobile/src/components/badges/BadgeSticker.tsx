import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Badge } from './Badge';
import { BADGE_STICKER_ASPECT, badgeStickerSilhouetteSvg } from './badge-svg';
import { BADGE_SHARE_SHADOW_COPIES } from './constants/badge-share';
import type { BadgeLevel, BadgeVisual } from './types';

const SILHOUETTE = badgeStickerSilhouetteSvg();

interface BadgeStickerProps {
  badge: BadgeVisual;
  level: BadgeLevel;
  size: number;
  tilt?: string;
}

/**
 * Share-image badge: white die-cut edge, no number, no ground, no shine.
 * Shadow is faint offset silhouettes so it survives view-shot on Android.
 */
export function BadgeSticker({ badge, level, size, tilt }: BadgeStickerProps) {
  const height = size / BADGE_STICKER_ASPECT;

  return (
    <View
      style={[
        styles.wrap,
        { width: size, height },
        tilt ? { transform: [{ rotate: tilt }] } : null,
      ]}
    >
      {BADGE_SHARE_SHADOW_COPIES.map((copy) => (
        <View
          key={`${copy.dy}-${copy.opacity}`}
          pointerEvents="none"
          style={[
            styles.shadow,
            {
              width: size,
              height,
              opacity: copy.opacity,
              transform: [{ translateX: copy.dx }, { translateY: copy.dy }],
            },
          ]}
        >
          <SvgXml height={height} width={size} xml={SILHOUETTE} />
        </View>
      ))}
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
    left: 0,
    top: 0,
  },
});
