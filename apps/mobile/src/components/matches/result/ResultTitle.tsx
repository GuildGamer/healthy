import { fontSize, fontWeight, lineHeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { displayFontFamily } from '@/lib/fonts';
import { MAX_TEXT_SCALE, MAX_TITLE_SCALE } from './constants';

interface ResultTitleProps {
  title: string;
  detail: string;
  color: string;
  detailColor: string;
  eyebrow?: string;
  /** A strong line above the title, such as "You earned a badge". */
  isEyebrowStrong?: boolean;
  size?: number;
  testID?: string;
}

/** The one big line of a step, and the quiet one under it. */
export function ResultTitle({
  title,
  detail,
  color,
  detailColor,
  eyebrow,
  isEyebrowStrong = false,
  size = 50,
  testID,
}: ResultTitleProps) {
  return (
    <View style={styles.block}>
      {eyebrow ? (
        <Text
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          numberOfLines={1}
          style={[
            styles.eyebrow,
            isEyebrowStrong ? styles.eyebrowStrong : null,
            { color: detailColor },
          ]}
        >
          {eyebrow}
        </Text>
      ) : null}
      <View accessibilityLabel={title.replace('\n', ' ')} accessibilityRole="header" accessible>
        {title.split('\n').map((line) => (
          <Text
            adjustsFontSizeToFit
            key={line}
            maxFontSizeMultiplier={MAX_TITLE_SCALE}
            minimumFontScale={0.5}
            numberOfLines={1}
            style={[styles.title, { color, fontSize: size, lineHeight: size + 4 }]}
            testID={testID}
          >
            {line}
          </Text>
        ))}
      </View>
      {detail ? (
        <Text
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          style={[styles.detail, { color: detailColor }]}
          testID={testID ? `${testID}-detail` : undefined}
        >
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignSelf: 'stretch',
  },
  eyebrow: {
    fontSize: fontSize.row,
    lineHeight: lineHeight.row,
    marginBottom: 6,
    textAlign: 'center',
  },
  eyebrowStrong: {
    fontSize: fontSize.callout,
    fontWeight: fontWeight.semibold,
    lineHeight: lineHeight.callout,
  },
  title: {
    fontFamily: displayFontFamily,
    letterSpacing: -1,
    textAlign: 'center',
  },
  detail: {
    fontSize: fontSize.callout,
    lineHeight: 24,
    marginTop: 8,
    textAlign: 'center',
  },
});
