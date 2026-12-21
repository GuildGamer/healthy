import { duration } from '@product/brand';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  runOnJS,
  useSharedValue,
  withSequence,
  withSpring,
  type SharedValue,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { playTapHaptic, playTickHaptic } from '@/lib/haptics';
import { dealDecision, isPastCommit, resistedDrag } from './deal-decision';
import { createPendingDeal } from './pending-deal';

/** Starts the drag after 10pt sideways; 14pt up or down first hands it to the scroll. */
const DRAG_START_OFFSET = 10;
const SCROLL_TAKEOVER_OFFSET = 14;
/** Settles in about a third of a second with no bounce, carrying the finger's speed. */
const DEAL_SPRING: WithSpringConfig = { duration: duration.deal, dampingRatio: 0.95 };
/** A dealt card leaves past the screen edge, tilt and all. */
const OFFSCREEN_RATIO = 1.2;
/**
 * A right swipe brings the last card back from the left, so the card under the
 * finger only follows part of the way instead of being swapped for it.
 */
const BACK_DRAG_FOLLOW = 0.4;
/** How far the nudge slides the top card to show the one behind it. */
export const NUDGE_DISTANCE = 64;
/**
 * The nudge's slide is too short to tilt the card by itself (about 1.5 degrees),
 * so it adds its own lean to stay visible.
 */
export const NUDGE_TILT_DEGREES = 5;

type DealDirection = 'forward' | 'back';

interface DeckSwipeOptions {
  count: number;
  /** The card's width, which sets how far a swipe has to travel. */
  cardWidth: number;
  isReduceMotionEnabled: boolean;
  /** Called whenever the top card changes, by gesture or by an assistive action. */
  onDeal: () => void;
  /** A card to put on top without dealing through the ones before it. */
  focusIndex?: number | null;
}

export interface DeckSwipe {
  activeIndex: number;
  /** The top card's offset from rest: negative as it slides off to show the next. */
  translateX: SharedValue<number>;
  /** Extra lean in degrees, added to the drag's tilt, that only the nudge drives. */
  nudgeTilt: SharedValue<number>;
  gesture: ReturnType<typeof Gesture.Pan>;
  dealNext: () => void;
  dealPrevious: () => void;
  /** Slides the top card aside and back, to show there is a card behind it. */
  nudge: () => void;
}

/**
 * Sideways through the deck without reordering it: the top card slides aside
 * to show the next, or a right swipe brings the last one back.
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
  const nudgeTilt = useSharedValue(0);
  const width = useSharedValue(cardWidth);
  const bounds = useSharedValue({ canGoBack: false, canGoForward: count > 1 });
  const wasPastCommit = useSharedValue(false);
  const pendingEntry = useRef<DealDirection | null>(null);
  const pendingDeal = useRef(createPendingDeal()).current;
  /** True from the moment a card starts leaving until the next one is on top. */
  const isExiting = useSharedValue(false);
  const activeIndex = Math.min(index, Math.max(count - 1, 0));
  const offscreen = Math.max(cardWidth, 1) * OFFSCREEN_RATIO;

  // Before paint, so a dealt card never shows a frame at the old offset.
  useLayoutEffect(() => {
    const entry = pendingEntry.current;
    pendingEntry.current = null;
    width.value = cardWidth;
    bounds.value = { canGoBack: activeIndex > 0, canGoForward: activeIndex < count - 1 };
    isExiting.value = false;
    nudgeTilt.value = 0;

    if (entry === 'back' && !isReduceMotionEnabled) {
      translateX.value = -offscreen;
      translateX.value = withSpring(0, DEAL_SPRING);
      return;
    }

    translateX.value = 0;
  }, [
    activeIndex,
    bounds,
    cardWidth,
    count,
    isExiting,
    isReduceMotionEnabled,
    nudgeTilt,
    offscreen,
    translateX,
    width,
  ]);

  useEffect(() => {
    if (focusIndex === null) {
      return;
    }

    translateX.value = 0;
    setIndex(focusIndex);
  }, [focusIndex, translateX]);

  const latest = useRef({ activeIndex, count, offscreen, isReduceMotionEnabled, onDeal });
  latest.current = { activeIndex, count, offscreen, isReduceMotionEnabled, onDeal };

  /** Moves the deck on to the card a leaving one was heading to, once. */
  function finishPendingDeal() {
    const nextIndex = pendingDeal.finish();
    if (nextIndex !== null) {
      setIndex(nextIndex);
    }
  }

  function deal(direction: DealDirection, velocity = 0) {
    const { activeIndex: current, count: total, offscreen: exitDistance } = latest.current;
    const nextIndex = direction === 'forward' ? current + 1 : current - 1;
    if (pendingDeal.isActive()) {
      return;
    }

    if (nextIndex < 0 || nextIndex >= total) {
      translateX.value = withSpring(0, { ...DEAL_SPRING, velocity });
      return;
    }

    latest.current.onDeal();
    void playTapHaptic();

    if (latest.current.isReduceMotionEnabled || direction === 'back') {
      pendingEntry.current = direction;
      setIndex(nextIndex);
      return;
    }

    pendingDeal.begin(nextIndex);
    isExiting.value = true;
    translateX.value = withSpring(-exitDistance, { ...DEAL_SPRING, velocity }, (finished) => {
      if (finished) {
        runOnJS(finishPendingDeal)();
      }
    });
  }

  function nudge() {
    const { activeIndex: current, count: total, isReduceMotionEnabled: isReduced } = latest.current;
    if (isReduced || current >= total - 1) {
      return;
    }

    translateX.value = withSequence(
      withSpring(-NUDGE_DISTANCE, DEAL_SPRING),
      withSpring(0, DEAL_SPRING),
    );
    nudgeTilt.value = withSequence(
      withSpring(-NUDGE_TILT_DEGREES, DEAL_SPRING),
      withSpring(0, DEAL_SPRING),
    );
  }

  const gesture = Gesture.Pan()
    .activeOffsetX([-DRAG_START_OFFSET, DRAG_START_OFFSET])
    .failOffsetY([-SCROLL_TAKEOVER_OFFSET, SCROLL_TAKEOVER_OFFSET])
    .onBegin(() => {
      cancelAnimation(translateX);
      cancelAnimation(nudgeTilt);
      nudgeTilt.value = 0;
      wasPastCommit.value = false;
      // Grabbing the deck while a card is still leaving deals it now, so the
      // next card is under the finger rather than the one that just left.
      if (isExiting.value) {
        runOnJS(finishPendingDeal)();
      }
    })
    .onUpdate((event) => {
      if (isExiting.value) {
        return;
      }

      const { canGoBack, canGoForward } = bounds.value;
      const followed = resistedDrag(event.translationX, width.value, canGoBack, canGoForward);
      translateX.value = followed > 0 ? followed * BACK_DRAG_FOLLOW : followed;

      const pastCommit =
        (canGoForward && isPastCommit(event.translationX, width.value) && event.translationX < 0) ||
        (canGoBack && isPastCommit(event.translationX, width.value) && event.translationX > 0);
      if (pastCommit !== wasPastCommit.value) {
        wasPastCommit.value = pastCommit;
        runOnJS(playTickHaptic)();
      }
    })
    .onEnd((event) => {
      if (isExiting.value) {
        return;
      }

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
      if (!success && !isExiting.value) {
        translateX.value = withSpring(0, DEAL_SPRING);
      }
    });

  return {
    activeIndex,
    translateX,
    nudgeTilt,
    gesture,
    dealNext: () => deal('forward'),
    dealPrevious: () => deal('back'),
    nudge,
  };
}
