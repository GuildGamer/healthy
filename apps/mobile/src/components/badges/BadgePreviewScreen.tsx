import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { DeckPushedPage, DeckSectionTitle } from '@/components/deck';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';
import { BADGE_BOOK_SIZE, BADGE_CARD_SIZE } from './constants';
import { BADGE_PREVIEW_SAMPLES, type BadgePreviewSample } from './preview-samples';
import { Badge } from './Badge';

/** Story-style board of every badge state, at book and card sizes. */
export function BadgePreviewScreen() {
  return (
    <DeckPushedPage
      onBack={() => goBackOrHome()}
      onPullRefresh={async () => undefined}
      testID="badge-preview-screen"
      title="Badge states"
    >
      <BadgePreviewBody />
    </DeckPushedPage>
  );
}

function BadgePreviewBody() {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.body}>
      <Text style={styles.lead}>
        Earned, locked and hidden, at the book size and the card size. Shine runs on the marked
        badges.
      </Text>
      <PreviewSizeSection isFirst size={BADGE_BOOK_SIZE} title="Book · 92" />
      <PreviewSizeSection size={BADGE_CARD_SIZE} title="Card · 178" />
    </View>
  );
}

function PreviewSizeSection({
  title,
  size,
  isFirst = false,
}: {
  title: string;
  size: number;
  isFirst?: boolean;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.section}>
      <DeckSectionTitle isFirst={isFirst} label={title} />
      <View style={styles.grid}>
        {BADGE_PREVIEW_SAMPLES.map((sample) => (
          <PreviewCell key={`${title}-${sample.id}`} sample={sample} size={size} />
        ))}
      </View>
    </View>
  );
}

function PreviewCell({ sample, size }: { sample: BadgePreviewSample; size: number }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.cell, { width: Math.max(size + 24, 108) }]}>
      <View style={styles.badgeSlot}>
        <Badge
          accessibilityLabel={sample.label}
          contestMetric={sample.contestMetric}
          level={sample.level}
          shine={sample.shine}
          size={size}
          state={sample.state}
          badge={sample.badge}
          testID={`badge-preview-${sample.id}-${size}`}
        />
      </View>
      <Text style={styles.caption}>{sample.label}</Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    body: {
      paddingTop: spacing.md,
      gap: spacing.lg,
    },
    lead: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
    },
    section: {
      gap: spacing.sm,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: spacing.sm,
      rowGap: spacing.md,
      overflow: 'visible',
    },
    cell: {
      alignItems: 'center',
      overflow: 'visible',
      paddingTop: spacing.md,
    },
    badgeSlot: {
      overflow: 'visible',
      alignItems: 'center',
      justifyContent: 'center',
    },
    caption: {
      marginTop: spacing.sm,
      color: theme.colors.text,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
  });
