import type { MatchMetric, BadgeDefinition } from '@product/contract';
import { fontWeight, spacing } from '@product/brand';
import { StyleSheet, View } from 'react-native';
import {
  SHARE_POSTER_HEIGHT,
  SHARE_POSTER_PADDING,
  SHARE_POSTER_RADIUS,
  SHARE_POSTER_WIDTH,
} from '@/components/challenges/SharePosterCard';
import { SharePosterText } from '@/components/challenges/SharePosterText';
import { DECK_KIND_BY_METRIC } from '@/components/deck';
import { ShareBrandLockup } from '@/components/share/ShareBrandLockup';
import { useTheme } from '@/theme';
import { Badge } from './Badge';
import type { BadgeLevel } from './types';

interface BadgeShareCardProps {
  badge: BadgeDefinition;
  level: BadgeLevel;
  contestMetric?: MatchMetric;
  corners?: 'round' | 'square';
  width?: number;
  height?: number;
}

/** Honor-family poster with the badge as the hero. */
export function BadgeShareCard({
  badge,
  level,
  contestMetric,
  corners = 'round',
  width = SHARE_POSTER_WIDTH,
  height = SHARE_POSTER_HEIGHT,
}: BadgeShareCardProps) {
  const theme = useTheme();
  const layoutScale = width / SHARE_POSTER_WIDTH;
  const pad = SHARE_POSTER_PADDING * layoutScale;
  const radius = corners === 'round' ? SHARE_POSTER_RADIUS : 0;
  const fill = shareFill(badge, contestMetric, theme.deckCards);
  const ink = theme.scheme === 'light' && theme.deckCards.hasToneRail ? theme.colors.text : '#F4F7FB';
  const sub = theme.scheme === 'light' ? theme.colors.muted : 'rgba(244,247,251,0.66)';

  return (
    <View
      style={[styles.shell, { width, height, backgroundColor: fill, borderRadius: radius }]}
      testID="badge-share-card"
    >
      <View style={[styles.body, { padding: pad }]}>
        <Badge
          contestMetric={contestMetric}
          level={level}
          size={Math.round(120 * layoutScale)}
          state="earned"
          badge={{ shape: badge.shape, tone: badge.tone, art: badge.art }}
        />
        <SharePosterText
          style={[styles.name, { color: ink, fontSize: 28 * layoutScale, marginTop: spacing.md * layoutScale }]}
        >
          {badge.name}
        </SharePosterText>
        <SharePosterText style={[styles.story, { color: sub, fontSize: 15 * layoutScale }]}>
          {badge.story}
        </SharePosterText>
        <View style={styles.spacer} />
        <ShareBrandLockup color={ink} height={Math.round(36 * layoutScale)} />
      </View>
    </View>
  );
}

function shareFill(
  badge: BadgeDefinition,
  contestMetric: MatchMetric | undefined,
  deckCards: ReturnType<typeof useTheme>['deckCards'],
): string {
  if (badge.tone === 'amber') {
    return deckCards.streak;
  }

  const metric = badge.metric ?? contestMetric;
  const kind = metric ? DECK_KIND_BY_METRIC[metric] : undefined;
  return kind ? deckCards[kind] : deckCards.strength;
}

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
  },
  body: {
    flex: 1,
  },
  name: {
    fontWeight: fontWeight.semibold,
    letterSpacing: -1,
  },
  story: {
    marginTop: 6,
  },
  spacer: {
    flex: 1,
  },
});
