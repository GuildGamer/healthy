import type { MatchStanding } from '@product/client';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BuildUpFill, RollingNumber } from '@/components/celebration';
import { DeckSectionTitle } from '@/components/deck';
import { SyncStatusLine } from '@/components/feedback/SyncStatusLine';
import { PinnedBadge } from '@/components/badges/PinnedBadge';
import { usePendingSync } from '@/lib/pending-sync-store';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { GroupFace } from './GroupFace';
import { type GroupRules } from './group-rule-copy';
import { groupToneFor } from './group-tone';
import { displayNameFor } from './group-today';
import { BOARD_COPY, GROUPS_COPY } from './match-copy';
import { formatScore } from './match-metric';
import { standingProgress } from './standing-progress';

const LANE_FACE_SIZE = 36;

interface GroupStandingsProps {
  standings: readonly MatchStanding[];
  rules: GroupRules;
  /** Contest id — used to add waiting reps to your own row. */
  matchId?: string;
  /** Opens a member's photo from their face; the rest of the row opens their sets. */
  onPreviewPhoto: (imageUri: string) => void;
  /** Leave the podium's three out of a finished board's list. */
  skipTop?: number;
  hasTitle?: boolean;
  /** A finished board's accolades, in words under each bar. */
  accolades?: ReadonlyMap<string, StandingAccolade>;
}

type StandingAccolade = { title: string; proof: string };

/** Standings as a divider list, each bar measured against the leader. */
export function GroupStandings({
  standings,
  rules,
  matchId,
  onPreviewPhoto,
  skipTop = 0,
  hasTitle = true,
  accolades,
}: GroupStandingsProps) {
  const sync = usePendingSync();
  // Waiting reps are not points, so they never go on top of a week's score.
  const pendingBonus =
    matchId && !rules.countsPoints ? (sync.pendingCountByMatchId.get(matchId) ?? 0) : 0;
  const leadScore = Math.max(
    0,
    ...standings.map((row) => row.score + (row.isYou ? pendingBonus : 0)),
  );
  const rows = standings.slice(skipTop);

  return (
    <View testID="match-standings">
      {hasTitle ? <DeckSectionTitle label={BOARD_COPY.standings} /> : null}
      {rows.map((row, index) => (
        <StandingLane
          accolade={accolades?.get(row.userId)}
          isFirst={index === 0}
          key={row.userId}
          leadScore={leadScore}
          matchId={matchId}
          onPreviewPhoto={onPreviewPhoto}
          pendingBonus={row.isYou ? pendingBonus : 0}
          row={row}
          rules={rules}
        />
      ))}
    </View>
  );
}

/** A pending seat shows no score at all; an empty one shows a dash, not a zero. */
function laneScoreText(row: MatchStanding, rules: GroupRules, displayScore: number): string {
  if (row.isPending) {
    return '';
  }

  if (displayScore === 0) {
    return GROUPS_COPY.noPlace;
  }

  const formatted = formatScore(rules, displayScore);
  if (!formatted.unit) {
    return formatted.value;
  }

  return `${formatted.value} ${formatted.unit}`;
}

function StandingLane({
  accolade,
  row,
  rules,
  leadScore,
  isFirst,
  matchId,
  onPreviewPhoto,
  pendingBonus,
}: {
  accolade?: StandingAccolade;
  row: MatchStanding;
  rules: GroupRules;
  leadScore: number;
  isFirst: boolean;
  matchId?: string;
  onPreviewPhoto: (imageUri: string) => void;
  pendingBonus: number;
}) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const displayScore = row.score + pendingBonus;
  const { fraction } = standingProgress({ score: displayScore, leadScore });
  const hasScore = displayScore > 0 && !row.isPending;
  const photo = row.image ?? null;
  const openActivity =
    matchId && !row.isPending
      ? () =>
          router.push({
            pathname: '/matches/[matchId]/member/[userId]',
            params: { matchId, userId: row.userId },
          } as unknown as Href)
      : undefined;

  return (
    <Pressable
      accessibilityHint={openActivity ? BOARD_COPY.openMemberSetsHint : undefined}
      accessibilityRole={openActivity ? 'button' : undefined}
      disabled={!openActivity}
      onPress={openActivity}
      style={({ pressed }) => [
        styles.lane,
        isFirst || row.isYou ? null : styles.divided,
        row.isYou ? styles.you : null,
        row.isPending ? styles.pending : null,
        openActivity && pressed ? styles.pressed : null,
      ]}
      testID={`match-standing-${row.userId}`}
    >
      <View>
        {hasScore ? (
          <RollingNumber format={String} style={styles.rank} value={row.rank} />
        ) : (
          <Text style={styles.rank}>{GROUPS_COPY.noPlace}</Text>
        )}
      </View>
      <GroupFace
        accessibilityLabel={`${row.displayName}’s photo`}
        image={photo}
        look="lit"
        name={row.displayName}
        onPress={photo ? () => onPreviewPhoto(photo) : undefined}
        size={LANE_FACE_SIZE}
        testID={`match-standing-avatar-${row.userId}`}
        userId={row.userId}
      />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>
              {displayNameFor(row)}
              {row.isPending ? <Text style={styles.note}> {BOARD_COPY.invited}</Text> : null}
            </Text>
            <PinnedBadge badgeId={row.pinnedBadgeId} level={row.pinnedBadgeLevel} />
          </View>
          <View style={styles.scoreBlock}>
            <Text style={styles.score}>{laneScoreText(row, rules, displayScore)}</Text>
            {pendingBonus > 0 ? (
              <SyncStatusLine
                compact
                label="syncing"
                testID={`match-standing-sync-${row.userId}`}
                tone="syncing"
              />
            ) : null}
          </View>
        </View>
        <View style={styles.track}>
          <BuildUpFill
            color={groupToneFor(theme, rules).tone}
            fill={fraction}
            withHaptics={false}
          />
        </View>
        {accolade ? (
          <Text style={styles.accolade} testID={`match-standing-accolade-${row.userId}`}>
            <Text style={styles.accoladeTitle}>{accolade.title}</Text>
            {` · ${accolade.proof}`}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    lane: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: spacing.xs,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    you: {
      backgroundColor: theme.colors.surface,
      borderRadius: 14,
      marginHorizontal: -spacing.sm,
      paddingHorizontal: 12,
    },
    pending: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.7,
    },
    rank: {
      width: 18,
      textAlign: 'center',
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
    },
    body: {
      flex: 1,
      minWidth: 0,
    },
    top: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    nameRow: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    name: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
    },
    note: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      fontWeight: fontWeight.regular,
    },
    scoreBlock: {
      alignItems: 'flex-end',
      gap: 2,
    },
    score: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
    },
    accolade: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      lineHeight: 18,
      marginTop: 6,
    },
    accoladeTitle: {
      color: theme.colors.text,
      fontWeight: fontWeight.semibold,
    },
    track: {
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.border,
      marginTop: 7,
      overflow: 'hidden',
    },
  });
