import type { MatchListItem, MatchStanding } from '@product/client';
import { fontSize, fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { formatBoardScore } from '@/components/matches/match-metric';
import { ProfileAvatar } from '@/components/profile';
import { type Theme, useThemedStyles } from '@/theme';
import { TODAY_COPY } from './constants/today-copy';
import { standingsFor } from './group-stakes';

const FACE_SIZE = 28;
/** A seat that has not accepted yet reads as held, not as losing. */
const PENDING_OPACITY = 0.5;

type ScoreRules = Pick<MatchListItem, 'scoringMode' | 'metric'>;
type GroupRosterProps = Pick<MatchListItem, 'roster' | 'standings'> & ScoreRules;

/** The person above you, you, and the person below. Falls back to the short roster. */
export function rosterAroundYou(
  match: Pick<MatchListItem, 'roster' | 'standings'>,
): MatchStanding[] {
  const standings = standingsFor(match);
  const youIndex = standings.findIndex((standing) => standing.isYou);
  if (youIndex < 0) {
    return standings.slice(0, 3);
  }

  const start = Math.max(0, youIndex - 1);
  return standings.slice(start, youIndex + 2);
}

/** The race beside you: who, and how far. No feed, nothing from outside the group. */
export function GroupRoster({ roster, standings, ...rules }: GroupRosterProps) {
  const rows = rosterAroundYou({ roster, standings });

  return (
    <View testID="home-group-roster">
      {rows.map((standing, index) => (
        <RosterRow isFirst={index === 0} key={standing.userId} rules={rules} standing={standing} />
      ))}
    </View>
  );
}

function RosterRow({
  standing,
  rules,
  isFirst,
}: {
  rules: ScoreRules;
  standing: MatchStanding;
  isFirst: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const name = standing.isYou ? TODAY_COPY.you : standing.displayName;
  const formatted = formatBoardScore(rules.scoringMode, rules.metric, standing.score);

  return (
    <View
      style={[
        styles.row,
        isFirst ? null : styles.divided,
        standing.isPending ? styles.pending : null,
      ]}
      testID={`home-roster-${standing.userId}`}
    >
      <ProfileAvatar imageUri={standing.image} name={standing.displayName} size={FACE_SIZE} />
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <Text style={styles.score}>
        {formatted.value}
        {formatted.unit ? <Text style={styles.unit}> {formatted.unit}</Text> : null}
      </Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.deckCards.track,
    },
    pending: {
      opacity: PENDING_OPACITY,
    },
    name: {
      flex: 1,
      color: theme.deckCards.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
    },
    score: {
      color: theme.deckCards.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },
    unit: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
    },
  });
