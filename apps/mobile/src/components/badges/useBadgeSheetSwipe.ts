import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { cancelAnimation, runOnJS, useSharedValue, withSpring } from 'react-native-reanimated';
import { playTapHaptic } from '@/lib/haptics';
import {
  SHEET_REST_MS,
  SHEET_SPRING,
  sheetDragOffset,
  sheetDrawCentre,
  sheetRestOffset,
  sheetSnapIndex,
} from './sheet-swipe';

/** Sideways movement that takes the drag; a pull-down fails first. */
const SIDEWAYS_START = 5;
const PULL_DOWN_FAIL = 16;

interface BadgeSheetSwipeOptions {
  count: number;
  startIndex: number;
  reduceMotion: boolean;
}

/**
 * The row has one position, `offset`, that only ever moves with the finger or
 * a spring. It is never reset when the middle badge changes: the position
 * updates on the UI thread and `index` in React a frame later, so a reset
 * would show the previous badge in the middle for that frame.
 *
 * `index` changes on release, not when the spring stops, so the words and
 * buttons answer the finger straight away. `drawCentre` follows once the row
 * is at rest, because drawing a badge is slow enough to be seen mid-swipe.
 *
 * The gesture is made once. Handing over a new one while a finger is down
 * resets its settings, and the second of two quick swipes would be dropped.
 */
export function useBadgeSheetSwipe({ count, startIndex, reduceMotion }: BadgeSheetSwipeOptions) {
  const [index, setIndex] = useState(startIndex);
  const offset = useSharedValue(sheetRestOffset(startIndex));
  const dragFrom = useSharedValue(0);
  /** The badge the row is on, or on its way to. */
  const targetIndex = useSharedValue(startIndex);
  const countValue = useSharedValue(count);
  const reduceValue = useSharedValue(reduceMotion);
  const indexRef = useRef(index);
  indexRef.current = index;
  const [drawn, setDrawn] = useState(startIndex);
  const drawCentre = sheetDrawCentre(drawn, index);
  if (drawCentre !== drawn) {
    setDrawn(drawCentre);
  }

  useEffect(() => {
    if (drawCentre === index) {
      return;
    }

    const timer = setTimeout(() => setDrawn(index), SHEET_REST_MS);
    return () => clearTimeout(timer);
  }, [drawCentre, index]);

  useEffect(() => {
    const next = Math.min(Math.max(startIndex, 0), Math.max(count - 1, 0));
    setIndex(next);
    targetIndex.value = next;
    countValue.value = count;
    offset.value = sheetRestOffset(next);
  }, [count, countValue, offset, startIndex, targetIndex]);

  useEffect(() => {
    reduceValue.value = reduceMotion;
  }, [reduceMotion, reduceValue]);

  const showBadge = useCallback((next: number) => {
    if (next === indexRef.current) {
      return;
    }

    void playTapHaptic();
    indexRef.current = next;
    setIndex(next);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.min(count - 1, Math.max(0, next));
      targetIndex.value = clamped;
      if (reduceMotion) {
        offset.value = sheetRestOffset(clamped);
        showBadge(clamped);
        return;
      }

      offset.value = withSpring(sheetRestOffset(clamped), SHEET_SPRING);
      showBadge(clamped);
    },
    [count, offset, reduceMotion, showBadge, targetIndex],
  );

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-SIDEWAYS_START, SIDEWAYS_START])
        .failOffsetY([-PULL_DOWN_FAIL, PULL_DOWN_FAIL])
        .onStart(() => {
          // Catching the row mid-flight keeps it under the finger.
          cancelAnimation(offset);
          dragFrom.value = offset.value;
        })
        .onUpdate((event) => {
          if (!reduceValue.value) {
            offset.value = sheetDragOffset(dragFrom.value - event.translationX, countValue.value);
          }
        })
        .onEnd((event) => {
          const next = sheetSnapIndex(
            targetIndex.value,
            countValue.value,
            event.translationX,
            event.velocityX,
          );
          targetIndex.value = next;
          offset.value = reduceValue.value
            ? sheetRestOffset(next)
            : withSpring(sheetRestOffset(next), { ...SHEET_SPRING, velocity: -event.velocityX });
          runOnJS(showBadge)(next);
        }),
    [countValue, dragFrom, offset, reduceValue, showBadge, targetIndex],
  );

  return { index, drawCentre, offset, gesture, goTo };
}
