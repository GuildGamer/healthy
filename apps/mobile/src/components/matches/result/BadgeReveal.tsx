import type { BadgePendingEvent } from '@product/contract';
import { popSpring } from '@product/brand';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { Badge } from '@/components/badges/Badge';
import { visualOf, type BadgeLevel } from '@/components/badges/types';

const SECOND_DELAY_MS = 470;

type Placement = { size: number; x: number; y: number; tilt: number; fromTilt: number };

const ONE: Placement = { size: 220, x: 0, y: 0, tilt: 0, fromTilt: -24 };
const FRONT: Placement = { size: 236, x: -56, y: -18, tilt: -7, fromTilt: -40 };
const BACK: Placement = { size: 184, x: 94, y: 56, tilt: 10, fromTilt: -30 };

interface BadgeRevealProps {
  events: readonly BadgePendingEvent[];
  scale: number;
  delayMs: number;
  isStill: boolean;
}

/** One badge lands. A second swings out from behind it. */
export function BadgeReveal({ events, scale, delayMs, isStill }: BadgeRevealProps) {
  const [first, second] = events;
  if (!first) {
    return null;
  }

  return (
    <View pointerEvents="none" style={[styles.room, { height: 300 * scale }]}>
      {second ? (
        <PopBadge
          delayMs={delayMs + SECOND_DELAY_MS}
          event={second}
          isStill={isStill}
          placement={BACK}
          scale={scale}
        />
      ) : null}
      <PopBadge
        delayMs={delayMs}
        event={first}
        isStill={isStill}
        placement={second ? FRONT : ONE}
        scale={scale}
      />
    </View>
  );
}

function PopBadge({
  event,
  placement,
  scale,
  delayMs,
  isStill,
}: {
  event: BadgePendingEvent;
  placement: Placement;
  scale: number;
  delayMs: number;
  isStill: boolean;
}) {
  const pop = useSharedValue(isStill ? 1 : 0);

  useEffect(() => {
    pop.value = isStill ? 1 : withDelay(delayMs, withSpring(1, popSpring));
  }, [delayMs, isStill, pop]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pop.value, [0, 0.35], [0, 1], 'clamp'),
    transform: [
      { translateX: placement.x * scale * pop.value },
      { translateY: placement.y * scale },
      { scale: 0.3 + 0.7 * pop.value },
      {
        rotate: `${interpolate(pop.value, [0, 1], [placement.fromTilt, placement.tilt])}deg`,
      },
    ],
  }));

  return (
    <Animated.View style={[styles.badge, style]}>
      <Badge
        accessibilityLabel={`${event.badge.name} badge`}
        badge={visualOf(event.badge)}
        level={event.level as BadgeLevel}
        size={placement.size * scale}
        state="earned"
        testID={`match-result-badge-${event.badgeId}`}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
  },
});
