import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  runOnJS,
  useSharedValue,
  withSpring,
  type SharedValue,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { playTapHaptic, playTickHaptic } from '@/lib/haptics';
import { dealDecision, isPastCommit, resistedDrag } from './deal-decision';

/** Starts the drag after 10pt sideways; 14pt up or down first hands it to the scroll. */
const DRAG_START_OFFSET = 10;
const SCROLL_TAKEOVER_OFFSET = 14;
/** Settles in about a third of a second with no bounce, carrying the finger's speed. */
const DEAL_SPRING: WithSpringConfig = { duration: 350, dampingRatio: 0.95 };
/** How far the one-time nudge slides the card to show what is behind it. */
export const NUDGE_DISTANCE = 30;

type DealDirection = 'forward' | 'back';

interface DeckSwipeOptions {
  count: number;
  /** How far apart cards sit, which is the card's width. */
  cardWidth: number;
  isReduceMotionEnabled: boolean;
  /** Called whenever the top card changes, by gesture or by an assistive action. */
  onDeal: () => void;
  /** A card to put on top without dealing through the ones before it. */
  focusIndex?: number | null;
}

export interface DeckSwipe {
  activeIndex: number;
  /** The pager's offset from the top card: negative as the next card comes in. */
  translateX: SharedValue<number>;
  gesture: ReturnType<typeof Gesture.Pan>;
  dealNext: () => void;
  dealPrevious: () => void;
  /** Slides the top card aside and back, once, to teach the swipe. */
  nudge: () => void;
}

/**
 * Sideways through the deck like a pager: the cards move together with the
 * finger, and a release deals the next one or brings the last one back.
 */
export function useDeckSwipe({
  count,
  cardWidth,
  isReduceMotionEnabled,
  onDeal,
  focusIndex = null,
}: DeckSwipeOptions): DeckSwipe {
  const [index, setIndex] = useState(focusIndex ?? 0);
  const translateX = useSharedValue(0);
  const width = useSharedValue(cardWidth);
  const bounds = useSharedValue({ canGoBack: false, canGoForward: count > 1 });
  const wasPastCommit = useSharedValue(false);
  const activeIndex = Math.min(index, Math.max(count - 1, 0));

  // Before paint, so a dealt card never shows a frame at the old offset.
  useLayoutEffect(() => {
    translateX.value = 0;
    width.value = cardWidth;
    bounds.value = { canGoBack: activeIndex > 0, canGoForward: activeIndex < count - 1 };
  }, [activeIndex, bounds, cardWidth, count, translateX, width]);

  useEffect(() => {
    if (focusIndex === null) {
      return;
    }

    translateX.value = 0;
    setIndex(focusIndex);
  }, [focusIndex, translateX]);

  const latest = useRef({ activeIndex, count, cardWidth, isReduceMotionEnabled, onDeal });
  latest.current = { activeIndex, count, cardWidth, isReduceMotionEnabled, onDeal };

  function settleAt(offset: number, velocity: number) {
    if (latest.current.isReduceMotionEnabled) {
      translateX.value = offset;
      return;
    }

    translateX.value = withSpring(offset, { ...DEAL_SPRING, velocity });
  }

  function deal(direction: DealDirection, velocity = 0) {
    const { activeIndex: current, count: total, cardWidth: stride } = latest.current;
    const nextIndex = direction === 'forward' ? current + 1 : current - 1;
    if (nextIndex < 0 || nextIndex >= total) {
      settleAt(0, velocity);
      return;
    }

    latest.current.onDeal();
    void playTapHaptic();

    if (latest.current.isReduceMotionEnabled) {
      setIndex(nextIndex);
      return;
    }

    const target = direction === 'forward' ? -stride : stride;
    translateX.value = withSpring(target, { ...DEAL_SPRING, velocity }, (finished) => {
      if (finished) {
        runOnJS(setIndex)(nextIndex);
      }
    });
  }

  function nudge() {
    if (latest.current.isReduceMotionEnabled || latest.current.count < 2) {
      return;
    }

    translateX.value = withSpring(-NUDGE_DISTANCE, DEAL_SPRING, (finished) => {
      if (finished) {
        translateX.value = withSpring(0, DEAL_SPRING);
      }
    });
  }

  const gesture = Gesture.Pan()
    .activeOffsetX([-DRAG_START_OFFSET, DRAG_START_OFFSET])
    .failOffsetY([-SCROLL_TAKEOVER_OFFSET, SCROLL_TAKEOVER_OFFSET])
    .onBegin(() => {
      cancelAnimation(translateX);
      wasPastCommit.value = false;
    })
    .onUpdate((event) => {
      const { canGoBack, canGoForward } = bounds.value;
      translateX.value = resistedDrag(event.translationX, width.value, canGoBack, canGoForward);

      const pastCommit =
        (canGoForward && isPastCommit(event.translationX, width.value) && event.translationX < 0) ||
        (canGoBack && isPastCommit(event.translationX, width.value) && event.translationX > 0);
      if (pastCommit !== wasPastCommit.value) {
        wasPastCommit.value = pastCommit;
        runOnJS(playTickHaptic)();
      }
    })
    .onEnd((event) => {
      const decision = dealDecision(event.translationX, event.velocityX, width.value);
      const { canGoBack, canGoForward } = bounds.value;

      if (decision === 'forward' && canGoForward) {
        runOnJS(deal)('forward', event.velocityX);
        return;
      }

      if (decision === 'back' && canGoBack) {
        runOnJS(deal)('back', event.velocityX);
        return;
      }

      translateX.value = withSpring(0, { ...DEAL_SPRING, velocity: event.velocityX });
    })
    .onFinalize((_event, success) => {
      if (!success) {
        translateX.value = withSpring(0, DEAL_SPRING);
      }
    });

  return {
    activeIndex,
    translateX,
    gesture,
    dealNext: () => deal('forward'),
    dealPrevious: () => deal('back'),
    nudge,
  };
}
