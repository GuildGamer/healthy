import { type ReactNode, useCallback, useMemo, useRef } from 'react';
import { type StyleProp, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { type ResultTapDirection, resultTapDirection } from './result-taps';

/** A finger that travels further than this is scrolling, not tapping. */
const TAP_MAX_DISTANCE = 10;

interface ResultTapZoneProps {
  onTap: (direction: ResultTapDirection) => void;
  /** Bands at the top and bottom left to the nav and the dock. */
  topInset?: number;
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
  /** Names the gesture, so tests can fire it. */
  testID: string;
  children?: ReactNode;
}

/**
 * Somewhere to tap back or on through the ending. The side is read from the
 * whole screen, so a small zone answers the same as a full one. Never put a
 * `Pressable` inside: Gesture Handler would take the tap as well.
 */
export function ResultTapZone({
  onTap,
  topInset = 0,
  bottomInset = 0,
  style,
  testID,
  children,
}: ResultTapZoneProps) {
  const { width } = useWindowDimensions();
  const latestOnTap = useRef(onTap);
  latestOnTap.current = onTap;
  const takeTap = useCallback(
    (direction: ResultTapDirection) => latestOnTap.current(direction),
    [],
  );

  // Kept between renders: a new gesture mid-tap would drop the tap.
  const gesture = useMemo(
    () =>
      Gesture.Tap()
        .withTestId(testID)
        .maxDistance(TAP_MAX_DISTANCE)
        .hitSlop({ top: -topInset, bottom: -bottomInset })
        .onEnd((event, isSuccess) => {
          if (isSuccess) {
            runOnJS(takeTap)(resultTapDirection(event.absoluteX, width));
          }
        }),
    [bottomInset, takeTap, testID, topInset, width],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={style}>
        {children}
      </View>
    </GestureDetector>
  );
}
