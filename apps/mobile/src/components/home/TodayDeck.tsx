import { spacing } from '@product/brand';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated as RnAnimated, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { DECK_CARD_RADIUS, DECK_PEEK_OFFSET } from '@/components/deck';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { DeckDots } from './DeckDots';
import { DeckNextLabel } from './DeckNextLabel';
import { deckItemTitle } from './deck-item-title';
import { deckPeekGeometry } from './deck-peek';
import type { DeckItem, TodayFocus } from './types/today-deck';
import { useCardArrival } from './useCardArrival';
import { useDeckNudge } from './useDeckNudge';
import { useDeckSwipe } from './useDeckSwipe';
import { useSwipeHint } from './useSwipeHint';

const CARD_TILT_DEGREES = 9;
/** Beatset night dims the next card's own fill; Clinic white's grey edge is already quiet. */
const RESTING_UNDER_OPACITY = { dimmed: 0.85, covered: 1 } as const;

interface TodayDeckProps {
  items: readonly DeckItem[];
  /** Finished cards, shown as dots ahead of the deck. */
  doneCount: number;
  renderItem: (item: DeckItem) => ReactNode;
  /** A challenge to open on, such as from its reminder. */
  focus?: TodayFocus | null;
}

/** Where a challenge's card sits in the deck, or null when it is not dealt. */
function focusIndexFor(items: readonly DeckItem[], focus: TodayFocus | null): number | null {
  if (!focus) {
    return null;
  }

  const index = items.findIndex(
    (item) => item.type === 'challenge' && item.challenge.challengeId === focus.challengeId,
  );
  return index >= 0 ? index : null;
}

/**
 * You only ever hold the top card; the edges of the next two show how much is
 * left. The last card has nothing behind it, as on the board.
 */
export function TodayDeck({ items, doneCount, renderItem, focus = null }: TodayDeckProps) {
  const styles = useThemedStyles(createStyles);
  const { deckCards } = useTheme();
  const isReduceMotionEnabled = useReduceMotion();
  const { isHintPending, markHintSeen } = useSwipeHint();
  const [cardWidth, setCardWidth] = useState(0);
  const swipe = useDeckSwipe({
    count: items.length,
    cardWidth,
    isReduceMotionEnabled,
    onDeal: markHintSeen,
    focusIndex: focusIndexFor(items, focus),
  });

  useEffect(() => {
    focus?.onHandled();
  }, [focus]);

  const topItem = items[swipe.activeIndex];
  const underItem = items[swipe.activeIndex + 1];
  const hasThirdLayer = Boolean(items[swipe.activeIndex + 2]);
  const canSwipe = items.length > 1;
  useDeckNudge(isHintPending && Boolean(underItem) && cardWidth > 0, swipe.nudge);

  const arrivalStyle = useCardArrival(items, topItem?.key, isReduceMotionEnabled);
  const peek = useMemo(() => deckPeekGeometry(cardWidth, 1), [cardWidth]);
  const farPeek = useMemo(() => deckPeekGeometry(cardWidth, 2), [cardWidth]);
  const revealedWidth = Math.max(cardWidth, 1);
  const restingUnderOpacity = deckCards.hasToneRail
    ? RESTING_UNDER_OPACITY.covered
    : RESTING_UNDER_OPACITY.dimmed;

  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: swipe.translateX.value },
      {
        rotate: `${
          interpolate(
            swipe.translateX.value,
            [-revealedWidth, 0, revealedWidth],
            [-CARD_TILT_DEGREES, 0, CARD_TILT_DEGREES],
          ) + swipe.nudgeTilt.value
        }deg`,
      },
    ],
  }));
  const underStyle = useAnimatedStyle(() => {
    const reveal = interpolate(
      Math.abs(swipe.translateX.value),
      [0, revealedWidth],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: interpolate(reveal, [0, 1], [restingUnderOpacity, 1]),
      transform: [
        { translateY: interpolate(reveal, [0, 1], [peek.restingLift, 0]) },
        { scale: interpolate(reveal, [0, 1], [peek.restingScale, 1]) },
      ],
    };
  });
  const underCoverStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(swipe.translateX.value),
      [0, revealedWidth],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));
  const farStyle = useAnimatedStyle(() => {
    const reveal = interpolate(
      Math.abs(swipe.translateX.value),
      [0, revealedWidth],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { translateY: interpolate(reveal, [0, 1], [farPeek.restingLift, peek.restingLift]) },
        { scale: interpolate(reveal, [0, 1], [farPeek.restingScale, peek.restingScale]) },
      ],
    };
  });

  if (!topItem) {
    return null;
  }

  return (
    <GestureHandlerRootView testID="home-deck">
      <GestureDetector gesture={swipe.gesture}>
        <View
          onLayout={(event: LayoutChangeEvent) => setCardWidth(event.nativeEvent.layout.width)}
          style={[styles.stack, { marginTop: DECK_PEEK_OFFSET * (items.length > 2 ? 2 : 1) }]}
        >
          {hasThirdLayer ? (
            <Animated.View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              pointerEvents="none"
              style={[styles.far, farStyle]}
              testID="home-deck-far"
            />
          ) : null}
          {underItem ? (
            <Animated.View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              key={underItem.key}
              pointerEvents="none"
              style={[styles.under, underStyle]}
              testID="home-deck-under"
            >
              {renderItem(underItem)}
              {deckCards.hasToneRail ? (
                <Animated.View
                  style={[styles.underCover, underCoverStyle]}
                  testID="home-deck-under-cover"
                />
              ) : null}
            </Animated.View>
          ) : null}
          <Animated.View key={topItem.key} style={topStyle} testID="home-deck-top">
            <RnAnimated.View style={arrivalStyle}>{renderItem(topItem)}</RnAnimated.View>
          </Animated.View>
        </View>
      </GestureDetector>
      {doneCount + items.length > 1 ? (
        <DeckDots activeIndex={swipe.activeIndex} cardCount={items.length} doneCount={doneCount} />
      ) : null}
      {canSwipe ? (
        <DeckNextLabel
          activeIndex={swipe.activeIndex}
          cardCount={items.length}
          nextTitle={underItem ? deckItemTitle(underItem) : null}
          onNext={swipe.dealNext}
          onPrevious={swipe.dealPrevious}
        />
      ) : null}
    </GestureHandlerRootView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stack: {
      marginBottom: spacing.sm,
    },
    /** The card behind the top one, in the same box and drawn under it. */
    under: {
      ...StyleSheet.absoluteFillObject,
    },
    /** The edge of the card two behind: no face, only a hint that more are waiting. */
    far: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: DECK_CARD_RADIUS,
      backgroundColor: theme.deckCards.hasToneRail
        ? theme.colors.border
        : theme.colors.surfaceRaised,
    },
    /** Clinic white draws the card behind as a plain grey edge, with no rail or face. */
    underCover: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: DECK_CARD_RADIUS,
      backgroundColor: theme.colors.border,
    },
  });
