import type { MatchStanding } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { duration, popSpring } from '@product/brand';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Badge } from '@/components/badges/Badge';
import { visualOf, type BadgeLevel } from '@/components/badges/types';
import { GroupFace } from '../GroupFace';
import { BADGE_LANDS_MS, badgePose, facePose } from './landing-motion';

/** The badge's own area at the top of its step, before scaling. */
export const BADGE_ROOM = 300;
/** The face's flip tops out this far above where the badge will rest. */
const FLIP_ABOVE = 54;
const SECOND_DELAY_MS = 470;

type Placement = { size: number; x: number; y: number; tilt: number };

const ONE: Placement = { size: 220, x: 0, y: 0, tilt: 0 };
const FRONT: Placement = { size: 236, x: -56, y: -18, tilt: -7 };
const BACK: Placement = { size: 184, x: 94, y: 56, tilt: 10 };
const BACK_FROM_TILT = -30;

export type FlipFrom = {
  standing: MatchStanding;
  /** Centre of your face as you leave the podium, on the stage. */
  x: number;
  y: number;
  size: number;
};

function placementFor(events: readonly BadgePendingEvent[]): Placement {
  return events.length > 1 ? FRONT : ONE;
}

/** Where the first badge comes to rest: the middle, or forward and left with a second behind it. */
export function badgeRest(
  events: readonly BadgePendingEvent[],
  center: { x: number; y: number },
  scale: number,
): { x: number; y: number } {
  const placement = placementFor(events);
  return { x: center.x + placement.x * scale, y: center.y + placement.y * scale };
}

interface BadgeRevealProps {
  events: readonly BadgePendingEvent[];
  /** Where the badge comes to rest, on the stage. */
  centerX: number;
  centerY: number;
  scale: number;
  sinceTap: SharedValue<number>;
  from: FlipFrom;
  isStill: boolean;
  /** Already landed when the stage opened. */
  isSettled: boolean;
  /** On the way back to the podium. */
  isLeaving: boolean;
}

/** Your face flips up off the block and comes round as the badge. A second swings out from behind. */
export function BadgeReveal({
  events,
  centerX,
  centerY,
  scale,
  sinceTap,
  from,
  isStill,
  isSettled,
  isLeaving,
}: BadgeRevealProps) {
  const [first, second] = events;
  if (!first) {
    return null;
  }

  const placement = placementFor(events);
  const rest = badgeRest(events, { x: centerX, y: centerY }, scale);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {second ? (
        <SecondBadge
          centerX={centerX}
          centerY={centerY}
          event={second}
          isLeaving={isLeaving}
          isSettled={isSettled}
          isStill={isStill}
          scale={scale}
        />
      ) : null}
      {isStill ? null : (
        <LeavingFace from={from} sinceTap={sinceTap} to={{ x: rest.x, y: rest.y - FLIP_ABOVE }} />
      )}
      <FirstBadge
        event={first}
        isStill={isStill}
        placement={placement}
        rest={rest}
        scale={scale}
        sinceTap={sinceTap}
      />
    </View>
  );
}

function LeavingFace({
  from,
  to,
  sinceTap,
}: {
  from: FlipFrom;
  to: { x: number; y: number };
  sinceTap: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const pose = facePose(sinceTap.value);
    return {
      opacity: pose.opacity,
      transform: [
        { perspective: 900 },
        { translateX: (to.x - from.x) * Math.max(pose.y, 0) },
        { translateY: (to.y - from.y) * pose.y },
        { scaleX: pose.scale },
        { scaleY: pose.scale * pose.squash },
        { rotateY: `${pose.spin}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.placed, { left: from.x - from.size / 2, top: from.y - from.size / 2 }, style]}
    >
      <GroupFace
        image={from.standing.image}
        look="lit"
        name={from.standing.displayName}
        size={from.size}
        userId={from.standing.userId}
      />
    </Animated.View>
  );
}

function FirstBadge({
  event,
  placement,
  rest,
  scale,
  sinceTap,
  isStill,
}: {
  event: BadgePendingEvent;
  placement: Placement;
  rest: { x: number; y: number };
  scale: number;
  sinceTap: SharedValue<number>;
  isStill: boolean;
}) {
  const size = placement.size * scale;
  const style = useAnimatedStyle(() => {
    if (isStill) {
      return { opacity: 1, transform: [{ rotate: `${placement.tilt}deg` }] };
    }

    const pose = badgePose(sinceTap.value);
    return {
      opacity: pose.opacity,
      transform: [
        { perspective: 900 },
        { translateY: pose.y },
        { scale: pose.scale },
        { rotate: `${placement.tilt}deg` },
        { rotateY: `${pose.spin}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.placed, centred(rest, size), style]}>
      <EarnedBadge event={event} hasShine={!isStill} size={size} />
    </Animated.View>
  );
}

function SecondBadge({
  event,
  centerX,
  centerY,
  scale,
  isStill,
  isSettled,
  isLeaving,
}: {
  event: BadgePendingEvent;
  centerX: number;
  centerY: number;
  scale: number;
  isStill: boolean;
  isSettled: boolean;
  isLeaving: boolean;
}) {
  const isThere = isStill || isSettled;
  const pop = useSharedValue(isThere ? 1 : 0);

  useEffect(() => {
    if (isLeaving) {
      pop.value = withTiming(0, { duration: duration.bump });
      return;
    }

    pop.value = isThere ? 1 : withDelay(BADGE_LANDS_MS + SECOND_DELAY_MS, withSpring(1, popSpring));
  }, [isLeaving, isThere, pop]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pop.value, [0, 0.35], [0, 1], 'clamp'),
    transform: [
      { translateX: BACK.x * scale * pop.value },
      { translateY: BACK.y * scale },
      { scale: 0.3 + 0.7 * pop.value },
      { rotate: `${interpolate(pop.value, [0, 1], [BACK_FROM_TILT, BACK.tilt])}deg` },
    ],
  }));
  const size = BACK.size * scale;

  return (
    <Animated.View style={[styles.placed, centred({ x: centerX, y: centerY }, size), style]}>
      <EarnedBadge event={event} hasShine={false} size={size} />
    </Animated.View>
  );
}

function EarnedBadge({
  event,
  size,
  hasShine,
}: {
  event: BadgePendingEvent;
  size: number;
  hasShine: boolean;
}) {
  return (
    <Badge
      accessibilityLabel={`${event.badge.name} badge`}
      badge={visualOf(event.badge)}
      level={event.level as BadgeLevel}
      shine={hasShine}
      size={size}
      state="earned"
      testID={`match-result-badge-${event.badgeId}`}
    />
  );
}

/** The badge is a little taller than wide; its box is square, so its centre is the rest point. */
function centred(point: { x: number; y: number }, size: number) {
  return {
    left: point.x - size / 2,
    top: point.y - size / 2,
    width: size,
    height: size,
    justifyContent: 'center' as const,
  };
}

const styles = StyleSheet.create({
  placed: {
    position: 'absolute',
  },
});
