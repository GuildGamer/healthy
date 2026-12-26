import { popSpring } from '@product/brand';
import { useEffect, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  runOnJS,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { playTapHaptic } from '@/lib/haptics';
import { SHEET_STEP, sheetSnapIndex } from './sheet-swipe';

/** Sideways movement that takes the drag; a pull-down fails first. */
const SIDEWAYS_START = 12;
const PULL_DOWN_FAIL = 16;

interface BadgeSheetSwipeOptions {
  count: number;
  startIndex: number;
  reduceMotion: boolean;
}

export function useBadgeSheetSwipe({ count, startIndex, reduceMotion }: BadgeSheetSwipeOptions) {
  const [index, setIndex] = useState(startIndex);
  const dragX = useSharedValue(0);
  const indexValue = useSharedValue(startIndex);
  const countValue = useSharedValue(count);
  const reduceValue = useSharedValue(reduceMotion);
  const indexRef = useRef(index);
  indexRef.current = index;

  useEffect(() => {
    const next = Math.min(Math.max(startIndex, 0), Math.max(count - 1, 0));
    setIndex(next);
    indexValue.value = next;
    countValue.value = count;
    dragX.value = 0;
  }, [count, countValue, dragX, indexValue, startIndex]);

  useEffect(() => {
    reduceValue.value = reduceMotion;
  }, [reduceMotion, reduceValue]);

  function settleTo(next: number) {
    if (next !== indexRef.current) {
      void playTapHaptic();
    }

    indexRef.current = next;
    indexValue.value = next;
    setIndex(next);
    dragX.value = 0;
  }

  function goTo(next: number) {
    const clamped = Math.min(count - 1, Math.max(0, next));
    if (reduceMotion) {
      settleTo(clamped);
      return;
    }

    const direction = clamped - indexRef.current;
    dragX.value = withSpring(-direction * SHEET_STEP, popSpring, (finished) => {
      if (finished) {
        runOnJS(settleTo)(clamped);
      }
    });
  }

  const gesture = Gesture.Pan()
    .activeOffsetX([-SIDEWAYS_START, SIDEWAYS_START])
    .failOffsetY([-PULL_DOWN_FAIL, PULL_DOWN_FAIL])
    .onBegin(() => {
      cancelAnimation(dragX);
    })
    .onUpdate((event) => {
      dragX.value = event.translationX;
    })
    .onEnd((event) => {
      const next = sheetSnapIndex(
        indexValue.value,
        countValue.value,
        event.translationX,
        event.velocityX,
      );

      if (reduceValue.value) {
        runOnJS(settleTo)(next);
        return;
      }

      const travel = -(next - indexValue.value) * SHEET_STEP;
      dragX.value = withSpring(travel, { ...popSpring, velocity: event.velocityX }, (finished) => {
        if (finished) {
          runOnJS(settleTo)(next);
        }
      });
    });

  return { index, dragX, gesture, goTo };
}
