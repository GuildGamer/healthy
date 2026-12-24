import type { MatchMetric } from '@product/contract';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { BADGE_ASPECT } from './badge-svg';
import { sampleHandoverTrack } from './handover-sample';
import { HANDOVER } from './handover-track';
import { Badge } from './Badge';
import type { BadgeLevel, BadgeVisual } from './types';

interface HandoverBadgeProps {
  elapsedMs: SharedValue<number>;
  scale: number;
  originY: number;
  layer: 'behind' | 'front' | 'rest';
  badge: BadgeVisual;
  level: BadgeLevel;
  shine: boolean;
  contestMetric?: MatchMetric;
}

/** The flying badge, sampled from `HANDOVER_TRACK` on the UI thread. */
export function HandoverBadge({
  elapsedMs,
  scale,
  originY,
  layer,
  badge,
  level,
  shine,
  contestMetric,
}: HandoverBadgeProps) {
  const restSize = HANDOVER.rest.size * scale;
  const restHeight = restSize / BADGE_ASPECT;

  const style = useAnimatedStyle(() => {
    const pose =
      layer === 'rest'
        ? sampleHandoverTrack(Number.POSITIVE_INFINITY)
        : sampleHandoverTrack(elapsedMs.value);
    const size = pose.size * scale;
    const visible =
      layer === 'rest' ||
      (layer === 'behind' ? !pose.front && pose.size > 0 : pose.front && pose.size > 0);

    return {
      opacity: visible ? 1 : 0,
      transform: [
        // The view is the hexagon's rest box, scaled about its own centre.
        { translateX: pose.x * scale - restSize / 2 },
        { translateY: originY + pose.y * scale - restHeight / 2 },
        { rotate: `${pose.rot}deg` },
        { scale: restSize === 0 ? 0 : size / restSize },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.base, { width: restSize, height: restHeight }, style]}
    >
      <Badge
        level={level}
        shine={shine}
        size={restSize}
        state="earned"
        badge={badge}
      />
    </Animated.View>
  );
}

const styles = {
  base: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
  },
};
