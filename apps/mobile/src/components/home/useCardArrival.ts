import { useLayoutEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import type { DeckItem } from './types/today-deck';

const ARRIVAL_DURATION_MS = 260;
const ARRIVAL_LIFT = 12;
const ARRIVAL_SCALE = 0.96;

/**
 * A card that lands on top after the deck is already on screen, such as a
 * group whose standings answered late, settles in rather than snapping over
 * the card you were reading. Swiping to a card already in the deck and the
 * first paint stay still.
 */
export function useCardArrival(
  items: readonly DeckItem[],
  topKey: string | undefined,
  isReduceMotionEnabled: boolean,
) {
  const progress = useRef(new Animated.Value(1)).current;
  const previousKeys = useRef<ReadonlySet<string> | null>(null);

  // Before paint, so the arriving card never shows a settled frame first.
  useLayoutEffect(() => {
    const seenBefore = previousKeys.current;
    previousKeys.current = new Set(items.map((item) => item.key));

    if (!seenBefore || !topKey || seenBefore.has(topKey) || isReduceMotionEnabled) {
      return;
    }

    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: ARRIVAL_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      // Matches the deck: a natively driven value can stick on its last frame.
      useNativeDriver: false,
    }).start();
  }, [isReduceMotionEnabled, items, progress, topKey]);

  // No fade: a see-through card over the one peeking behind reads as two faces.
  return useMemo(
    () => ({
      transform: [
        {
          translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [ARRIVAL_LIFT, 0] }),
        },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [ARRIVAL_SCALE, 1] }) },
      ],
    }),
    [progress],
  );
}
