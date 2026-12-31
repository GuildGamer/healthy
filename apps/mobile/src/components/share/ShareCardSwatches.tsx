import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  type ActivityCardKind,
  CARD_COLOURS,
} from '@/components/challenges/activity-cards/card-colors';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { type Theme, useThemedStyles } from '@/theme';

const TARGET = 48;
const RING = 40;
const DOT = 30;

/** The colours one card comes in. Each card keeps its own choice. */
export function ShareCardSwatches({
  kind,
  selected,
  onSelect,
}: {
  kind: ActivityCardKind;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View accessibilityLabel={SHARE_COPY.colour} style={styles.row} testID="share-card-swatches">
      {CARD_COLOURS[kind].map(({ name, swatch }, index) => {
        const isSelected = index === selected;
        return (
          <Pressable
            accessibilityLabel={name}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={name}
            onPress={() => onSelect(index)}
            style={styles.target}
            testID={`share-card-swatch-${index}`}
          >
            <View style={[styles.ring, isSelected ? styles.ringOn : null]}>
              <Svg height={DOT} viewBox="0 0 30 30" width={DOT}>
                <Circle cx={15} cy={15} fill={swatch[0]} r={15} />
                {swatch[1] ? <Path d="M21 1.3A15 15 0 0 1 9 28.7Z" fill={swatch[1]} /> : null}
              </Svg>
              <View style={styles.rim} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 4,
    },
    target: {
      width: TARGET,
      height: TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ring: {
      width: RING,
      height: RING,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RING / 2,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    ringOn: {
      borderColor: theme.colors.text,
    },
    /** Keeps black visible on a dark page and yellow on a light one. */
    rim: {
      position: 'absolute',
      width: DOT,
      height: DOT,
      borderRadius: DOT / 2,
      borderWidth: 1,
      borderColor: theme.colors.text,
      opacity: 0.22,
    },
  });
