import { fontSize, fontWeight, lineHeight } from '@product/brand';
import type { SharedValue } from 'react-native-reanimated';
import { StyleSheet, Text, View } from 'react-native';
import { displayFontFamily } from '@/lib/fonts';
import { MAX_TEXT_SCALE, MAX_TITLE_SCALE } from './constants';
import { Follow, Slam, type StageCue } from './StageCues';

interface ResultTitleProps {
  title: string;
  detail: string;
  color: string;
  detailColor: string;
  eyebrow?: string;
  /** A strong line above the title, such as "You earned a badge". */
  isEyebrowStrong?: boolean;
  size?: number;
  /** What you were called for it, under the score: "Comeback King · 5th to 2nd". */
  accolade?: { title: string; proof: string } | null;
  /** When each line lands. Without it the title is simply there. */
  entrance?: {
    clock: SharedValue<number>;
    titleAt: number;
    detailAt: number;
    /** Left out, the line above the title is there from the start. */
    eyebrowAt?: number;
  } | null;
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
  accolade = null,
  entrance = null,
  testID,
}: ResultTitleProps) {
  const cue = (at: number | undefined): StageCue | null =>
    entrance && at !== undefined ? { clock: entrance.clock, at } : null;

  return (
    <View style={styles.block}>
      {eyebrow ? (
        <Follow cue={cue(entrance?.eyebrowAt)}>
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
        </Follow>
      ) : null}
      <Slam cue={cue(entrance?.titleAt)}>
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
      </Slam>
      <Follow cue={cue(entrance?.detailAt)}>
        {detail ? (
          <Text
            maxFontSizeMultiplier={MAX_TEXT_SCALE}
            style={[styles.detail, { color: detailColor }]}
            testID={testID ? `${testID}-detail` : undefined}
          >
            {detail}
          </Text>
        ) : null}
        {accolade ? (
          <Text
            maxFontSizeMultiplier={MAX_TEXT_SCALE}
            style={[styles.accolade, { color: detailColor }]}
            testID={testID ? `${testID}-accolade` : undefined}
          >
            <Text style={[styles.accoladeTitle, { color }]}>{accolade.title}</Text>
            {` · ${accolade.proof}`}
          </Text>
        ) : null}
      </Follow>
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
  accolade: {
    fontSize: fontSize.callout,
    lineHeight: 24,
    textAlign: 'center',
  },
  accoladeTitle: {
    fontWeight: fontWeight.semibold,
  },
  detail: {
    fontSize: fontSize.callout,
    lineHeight: 24,
    marginTop: 8,
    textAlign: 'center',
  },
});
