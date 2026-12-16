import { spacing } from '@product/brand';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated as RnAnimated, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { DECK_CARD_HEIGHT, DECK_LIFT_ROOM } from '@/components/deck';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { useThemedStyles } from '@/theme';
import { DeckNextLabel } from './DeckNextLabel';
import { deckCardWidth } from './deck-peek';
import { deckItemTitle } from './deck-item-title';
import type { DeckItem, TodayFocus } from './types/today-deck';
import { useCardArrival } from './useCardArrival';
import { useDeckSwipe } from './useDeckSwipe';
import { useSwipeHint } from './useSwipeHint';

interface TodayDeckProps {
  items: readonly DeckItem[];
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
 * You hold the top card; the next one's edge shows on the right, the way a
 * sideways pager teaches the swipe. Cards move together with the finger.
 */
export function TodayDeck({ items, renderItem, focus = null }: TodayDeckProps) {
  const styles = useThemedStyles(createStyles);
  const isReduceMotionEnabled = useReduceMotion();
  const { isHintPending, markHintSeen } = useSwipeHint();
  const [stackWidth, setStackWidth] = useState(0);
  const cardWidth = deckCardWidth(stackWidth);
  const swipe = useDeckSwipe({
    count: items.length,
    cardWidth: cardWidth || stackWidth,
    isReduceMotionEnabled,
    onDeal: markHintSeen,
    focusIndex: focusIndexFor(items, focus),
  });
  const hasNudged = useRef(false);

  useEffect(() => {
    focus?.onHandled();
  }, [focus]);

  useEffect(() => {
    if (hasNudged.current || !isHintPending || stackWidth <= 0 || items.length < 2) {
      return;
    }

    hasNudged.current = true;
    swipe.nudge();
    markHintSeen();
  }, [isHintPending, items.length, markHintSeen, stackWidth, swipe]);

  const topItem = items[swipe.activeIndex];
  const previousItem = items[swipe.activeIndex - 1];
  const underItem = items[swipe.activeIndex + 1];
  const arrivalStyle = useCardArrival(items, topItem?.key, isReduceMotionEnabled);
  const canSwipe = items.length > 1;
  const pagerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipe.translateX.value }],
  }));

  if (!topItem) {
    return null;
  }

  const stride = cardWidth || stackWidth;

  return (
    <GestureHandlerRootView testID="home-deck">
      <GestureDetector gesture={swipe.gesture}>
        <View
          onLayout={(event: LayoutChangeEvent) => setStackWidth(event.nativeEvent.layout.width)}
          style={styles.stack}
        >
          <Animated.View style={[styles.pager, pagerStyle]}>
            {previousItem ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={[styles.card, { width: stride || '100%', left: -stride }]}
              >
                {renderItem(previousItem)}
              </View>
            ) : null}
            <Animated.View
              style={[styles.card, { width: stride || '100%', left: 0 }]}
              testID="home-deck-top"
            >
              <RnAnimated.View style={arrivalStyle}>{renderItem(topItem)}</RnAnimated.View>
            </Animated.View>
            {underItem ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={[styles.card, { width: stride || '100%', left: stride }]}
                testID="home-deck-under"
              >
                {renderItem(underItem)}
              </View>
            ) : null}
          </Animated.View>
        </View>
      </GestureDetector>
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

const createStyles = () =>
  StyleSheet.create({
    stack: {
      height: DECK_CARD_HEIGHT + DECK_LIFT_ROOM,
      marginBottom: spacing.sm,
      overflow: 'hidden',
    },
    pager: {
      height: DECK_CARD_HEIGHT,
    },
    card: {
      position: 'absolute',
      top: 0,
      height: DECK_CARD_HEIGHT,
    },
  });
