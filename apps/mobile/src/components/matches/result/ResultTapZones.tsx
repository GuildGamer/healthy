import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { RESULT_COPY } from '../match-copy';
import {
  RESULT_TAP_EDGE,
  RESULT_TAP_MAX_DISTANCE,
  resultTapStep,
} from './result-tap-step';

interface ResultTapZonesProps {
  enabled: boolean;
  /** The final board keeps its list tappable; only the edges step. */
  edgeOnly: boolean;
  onBack: () => void;
  onNext: () => void;
}

/** Status-style taps: left goes back, right goes on. */
export function ResultTapZones({ enabled, edgeOnly, onBack, onNext }: ResultTapZonesProps) {
  const [width, setWidth] = useState(0);
  const tap = useMemo(
    () =>
      Gesture.Tap()
        .withTestId('match-result-tap')
        .enabled(enabled)
        .maxDistance(RESULT_TAP_MAX_DISTANCE)
        .runOnJS(true)
        .onEnd((event, success) => {
          if (!success) {
            return;
          }

          const step = resultTapStep(event.x, width, edgeOnly);
          if (step === 'back') {
            onBack();
            return;
          }
          if (step === 'next') {
            onNext();
          }
        }),
    [edgeOnly, enabled, onBack, onNext, width],
  );

  if (!enabled) {
    return null;
  }

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      pointerEvents="box-none"
      style={styles.layer}
      testID="match-result-taps"
    >
      <GestureDetector gesture={tap}>
        <View
          accessibilityLabel={RESULT_COPY.nextStep}
          accessibilityRole="button"
          pointerEvents={edgeOnly ? 'box-none' : 'auto'}
          style={styles.hit}
        >
          {edgeOnly ? (
            <>
              <View
                accessibilityLabel={RESULT_COPY.previousStep}
                accessibilityRole="button"
                style={styles.edgeLeft}
              />
              <View
                accessibilityLabel={RESULT_COPY.nextStep}
                accessibilityRole="button"
                style={styles.edgeRight}
              />
            </>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
  hit: {
    flex: 1,
  },
  edgeLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: RESULT_TAP_EDGE,
  },
  edgeRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: RESULT_TAP_EDGE,
  },
});
