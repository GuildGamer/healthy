import { StyleSheet, View } from 'react-native';
import { DeckNavButton } from '@/components/deck';
import { RESULT_COPY } from '../match-copy';
import { NAV_HEIGHT, RESULT_GUTTER } from './constants';

interface ResultNavProps {
  step: number;
  total: number;
  activeColor: string;
  idleColor: string;
  onClose: () => void;
}

/** How far through the ending you are, and the way out. */
export function ResultNav({ step, total, activeColor, idleColor, onClose }: ResultNavProps) {
  return (
    <View style={styles.row}>
      {total > 1 ? (
        <View
          accessibilityLabel={RESULT_COPY.step(step, total)}
          accessibilityRole="progressbar"
          accessible
          style={styles.segments}
          testID="match-result-progress"
        >
          {Array.from({ length: total }, (_, index) => (
            <View
              key={index}
              style={[styles.segment, { backgroundColor: index < step ? activeColor : idleColor }]}
            />
          ))}
        </View>
      ) : (
        <View style={styles.segments} />
      )}
      <DeckNavButton
        accessibilityLabel={RESULT_COPY.close}
        glyph="close"
        onPress={onClose}
        testID="match-result-close"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: NAV_HEIGHT,
    paddingHorizontal: RESULT_GUTTER,
  },
  segments: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
});
