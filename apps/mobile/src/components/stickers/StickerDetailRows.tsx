import { fontSize, fontWeight } from '@product/brand';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { STICKER_RIMS } from './sticker-shapes';
import type { DetailContent, DetailLadderStep } from './detail-content';

interface StickerDetailRowsProps {
  content: DetailContent;
  posterUri: string | null;
  onOpenProof: () => void;
}

/** The rule, the ladder, and the set that earned it. */
export function StickerDetailRows({ content, posterUri, onOpenProof }: StickerDetailRowsProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.block}>
      <Text style={styles.rule}>{content.rule}</Text>
      {content.ladder ? <LadderRow steps={content.ladder} /> : null}
      {content.proofTitle ? (
        <ProofRow
          meta={content.proofMeta}
          onPress={content.proofClipId ? onOpenProof : undefined}
          posterUri={posterUri}
          title={content.proofTitle}
        />
      ) : null}
    </View>
  );
}

function LadderRow({ steps }: { steps: readonly DetailLadderStep[] }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.ladder}>
      {steps.map((step, index) => (
        <LadderStep key={step.name} rim={rimAt(index)} step={step} />
      ))}
    </View>
  );
}

function LadderStep({
  step,
  rim,
}: {
  step: DetailLadderStep;
  rim: 'bronze' | 'silver' | 'gold';
}) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const fill = step.held ? STICKER_RIMS[rim][1] : theme.colors.border;

  return (
    <View style={styles.step}>
      <View
        accessibilityLabel={step.name}
        style={[styles.dot, { backgroundColor: fill }, step.held ? styles.dotHeld : null]}
      >
        {step.held ? <Glyph color="#FFFFFF" name="check" size={11} strokeWidth={3.4} /> : null}
      </View>
      <View style={styles.stepBody}>
        <Text style={styles.need}>{step.need}</Text>
        {step.best ? <Text style={styles.when}>{step.best}</Text> : null}
        {step.when ? <Text style={styles.when}>{step.when}</Text> : null}
        {step.progress != null ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(step.progress * 100)}%` }]} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function ProofRow({
  title,
  meta,
  posterUri,
  onPress,
}: {
  title: string;
  meta: string | null;
  posterUri: string | null;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const body = (
    <>
      <View style={styles.thumb}>
        {posterUri ? (
          <Image contentFit="cover" source={{ uri: posterUri }} style={styles.thumbImage} />
        ) : (
          <Glyph color="#FFFFFF" name="play" size={16} />
        )}
      </View>
      <View style={styles.proofText}>
        <Text style={styles.proofTitle}>{title}</Text>
        {meta ? <Text style={styles.when}>{meta}</Text> : null}
      </View>
      {onPress ? <Glyph color={colors.muted} name="forward" size={16} strokeWidth={2} /> : null}
    </>
  );

  if (!onPress) {
    return <View style={styles.proof}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.proof, pressed ? styles.pressed : null]}
      testID="sticker-detail-proof"
    >
      {body}
    </Pressable>
  );
}

function rimAt(index: number): 'bronze' | 'silver' | 'gold' {
  if (index === 0) {
    return 'bronze';
  }

  if (index === 1) {
    return 'silver';
  }

  return 'gold';
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    block: {
      marginTop: 22,
      paddingHorizontal: 4,
    },
    rule: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      fontWeight: fontWeight.semibold,
      marginBottom: 4,
    },
    ladder: {
      flexDirection: 'row',
      gap: 6,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
    },
    step: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    dot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    dotHeld: {
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.85)',
    },
    stepBody: {
      flex: 1,
      minWidth: 0,
    },
    need: {
      color: theme.colors.text,
      fontSize: fontSize.callout,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.3,
    },
    when: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      marginTop: 2,
    },
    track: {
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      overflow: 'hidden',
      marginTop: 6,
    },
    fill: {
      height: '100%',
      backgroundColor: theme.colors.primary,
    },
    proof: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
      paddingVertical: 10,
    },
    thumb: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    thumbImage: {
      width: '100%',
      height: '100%',
    },
    proofText: {
      flex: 1,
      minWidth: 0,
    },
    proofTitle: {
      color: theme.colors.text,
      fontSize: fontSize.md,
    },
    pressed: {
      opacity: 0.7,
    },
  });
