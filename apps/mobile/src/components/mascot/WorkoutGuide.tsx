import { fontSize, fontWeight, radii, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { GoatLoop } from './GoatLoop';
import { type GoatActivity, WORKOUT_GUIDE, WORKOUT_GUIDE_COPY } from './goat-activity';

interface WorkoutGuideProps {
  activity: GoatActivity;
  /** The activity's name, as a heading. Omit where the screen already names it. */
  title?: string;
  /** How it is counted, such as "Sets counted by the camera". */
  countedBy?: string;
  testID?: string;
}

/** The goat doing the move, large, with how to do it and why it helps. */
export function WorkoutGuide({ activity, title, countedBy, testID }: WorkoutGuideProps) {
  const styles = useThemedStyles(createStyles);
  const guide = WORKOUT_GUIDE[activity];

  return (
    <View testID={testID}>
      <View style={styles.stage}>
        <GoatLoop activity={activity} size="sheet" />
      </View>
      {title ? (
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      ) : null}
      {countedBy ? (
        <View style={styles.counted}>
          <View style={styles.dot} />
          <Text style={styles.countedText}>{countedBy}</Text>
        </View>
      ) : null}
      <Text style={styles.label}>{WORKOUT_GUIDE_COPY.howTitle}</Text>
      <Text style={styles.body}>{guide.how}</Text>
      <Text style={styles.label}>{WORKOUT_GUIDE_COPY.whyTitle}</Text>
      <Text style={styles.body}>{guide.why}</Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stage: {
      borderRadius: radii.xl,
      overflow: 'hidden',
      backgroundColor: theme.colors.surfaceRaised,
      marginTop: spacing.xs,
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.sheetTitle,
      fontWeight: fontWeight.bold,
      lineHeight: 30,
      marginTop: spacing.md,
    },
    counted: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: 6,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.accent,
    },
    countedText: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
    },
    label: {
      color: theme.colors.muted,
      fontSize: fontSize.xxs,
      fontWeight: fontWeight.semibold,
      letterSpacing: 1.3,
      textTransform: 'uppercase',
      marginTop: spacing.md,
    },
    body: {
      color: theme.colors.text,
      fontSize: fontSize.sm,
      lineHeight: 21,
      marginTop: spacing.xs,
    },
  });
