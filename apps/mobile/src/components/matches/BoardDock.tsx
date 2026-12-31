import type { MatchBoard } from '@product/client';
import { fontSize, fontWeight, lineHeight } from '@product/brand';
import { StyleSheet, Text } from 'react-native';
import { DeckButton } from '@/components/deck';
import type { GlyphName } from '@/components/icons';
import { type Theme, useThemedStyles } from '@/theme';
import { boardLeadLine } from './board-lead';
import { BOARD_COPY } from './match-copy';
import { type MatchSessionRoute, matchBoardAction } from './match-metric';
import { dockLine } from './week-round';

const SESSION_GLYPH: Record<MatchSessionRoute, GlyphName> = {
  walk: 'walk',
  pose: 'strength',
};

interface BoardDockProps {
  match: MatchBoard;
  /** What the page is showing: this week, or the whole contest. */
  race: MatchBoard;
  isWaiting: boolean;
  /** Reps done but not synced, which already count towards your number. */
  waitingReps?: number;
  onAct: (session: MatchSessionRoute | null) => void;
  onShare: () => void;
  onSeeResult: () => void;
}

/**
 * What this group needs from you. While nobody else is in, that is the link;
 * playing stays beside it, quieter, because your score counts from now.
 */
export function BoardDock({
  match,
  race,
  isWaiting,
  waitingReps = 0,
  onAct,
  onShare,
  onSeeResult,
}: BoardDockProps) {
  const styles = useThemedStyles(createStyles);

  if (match.status === 'completed') {
    return (
      <DeckButton
        glyph="trophy"
        label={BOARD_COPY.seeResult}
        onPress={onSeeResult}
        testID="match-see-result"
      />
    );
  }

  const action = matchBoardAction(match.scoringMode, match.metric);
  const actButton = (
    <DeckButton
      glyph={action.session ? SESSION_GLYPH[action.session] : undefined}
      label={action.label}
      onPress={() => onAct(action.session)}
      testID="match-do-set"
      variant={isWaiting ? 'tonal' : 'primary'}
    />
  );

  if (!isWaiting) {
    const leadLine =
      (match.weekly ? dockLine(match.metric, match.weekly, waitingReps) : null) ??
      boardLeadLine(race);
    return (
      <>
        {leadLine ? (
          <Text style={styles.lead} testID="match-lead-line">
            {leadLine}
          </Text>
        ) : null}
        {actButton}
      </>
    );
  }

  return (
    <>
      <DeckButton
        glyph="share"
        label={BOARD_COPY.shareLink}
        onPress={onShare}
        testID="match-share-link"
      />
      {actButton}
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    lead: {
      color: theme.colors.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
      lineHeight: lineHeight.sm,
      textAlign: 'center',
    },
  });
