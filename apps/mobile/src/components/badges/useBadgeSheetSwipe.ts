import { popSpring } from '@product/brand';
import { useEffect, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { cancelAnimation, runOnJS, useSharedValue, withSpring } from 'react-native-reanimated';
import { playTapHaptic } from '@/lib/haptics';
import { sheetRestOffset, sheetSnapIndex } from './sheet-swipe';

/** Sideways movement that takes the drag; a pull-down fails first. */
const SIDEWAYS_START = 12;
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

  function settleOn(next: number) {
    if (next === indexRef.current) {
      return;
    }

    void playTapHaptic();
    indexRef.current = next;
    setIndex(next);
  }

  function goTo(next: number) {
    const clamped = Math.min(count - 1, Math.max(0, next));
    targetIndex.value = clamped;
    if (reduceMotion) {
      offset.value = sheetRestOffset(clamped);
      settleOn(clamped);
      return;
    }

    offset.value = withSpring(sheetRestOffset(clamped), popSpring, (finished) => {
      if (finished) {
        runOnJS(settleOn)(clamped);
      }
    });
  }

  const gesture = Gesture.Pan()
    .activeOffsetX([-SIDEWAYS_START, SIDEWAYS_START])
    .failOffsetY([-PULL_DOWN_FAIL, PULL_DOWN_FAIL])
    .onStart(() => {
      // Catching the row mid-flight: keep it under the finger and count the
      // badge it was heading for, so quick swipes never lag behind.
      cancelAnimation(offset);
      dragFrom.value = offset.value;
      runOnJS(settleOn)(targetIndex.value);
    })
    .onUpdate((event) => {
      if (!reduceValue.value) {
        offset.value = dragFrom.value - event.translationX;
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

      if (reduceValue.value) {
        offset.value = sheetRestOffset(next);
        runOnJS(settleOn)(next);
        return;
      }

      offset.value = withSpring(
        sheetRestOffset(next),
        { ...popSpring, velocity: -event.velocityX },
        (finished) => {
          if (finished) {
            runOnJS(settleOn)(next);
          }
        },
      );
    });

  return { index, offset, gesture, goTo };
}
