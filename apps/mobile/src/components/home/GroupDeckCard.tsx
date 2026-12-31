import { fontSize, fontWeight, spacing } from '@product/brand';
import { matchTimeLeft } from '@product/contract/match-board';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DECK_KIND_GLYPH, DeckButton, DeckCardFrame, DeckEyebrow } from '@/components/deck';
import { type MatchSessionRoute, matchBoardAction } from '@/components/matches/match-metric';
import { NudgeSheet } from '@/components/matches/NudgeSheet';
import { useFaceTaps } from '@/components/matches/useFaceTaps';
import { ProfileAvatar } from '@/components/profile';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { TODAY_COPY } from './constants/today-copy';
import { WEEK_COPY } from '@/components/matches/match-copy';
import { overallLine, weekListItem } from '@/components/matches/week-round';
import { groupCardCopy } from './group-card-copy';
import { groupStakeFor, nudgeTargetFor } from './group-stakes';
import { GroupRoster } from './GroupRoster';
import { minutesAgoLabel } from './today-labels';
import type { GroupDeckItem } from './types/today-deck';
import { useHomeGroupReact } from './useHomeGroupReact';

const PRESENCE_FACE = 22;

interface GroupDeckCardProps {
  item: GroupDeckItem;
  now: Date;
  senderName: string;
  onAct: (session: MatchSessionRoute | null) => void;
  onOpen: () => void;
  onToast: (message: string) => void;
}

/** A live group dealt into the day. The board is one tap into the card. */
export function GroupDeckCard({
  item,
  now,
  senderName,
  onAct,
  onOpen,
  onToast,
}: GroupDeckCardProps) {
  const { deckCards } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { match, kind } = item;
  const tone = deckCards.tones[kind];
  const action = matchBoardAction(match.scoringMode, match.metric);
  const race = weekListItem(match);
  const overall = overallLine(match);
  const copy = groupCardCopy(match, now);
  const stake = groupStakeFor(match, now);
  const nudgeTarget = stake === 'settled_today' ? nudgeTargetFor(match) : null;
  const everyoneDone = stake === 'settled_today' && nudgeTarget === null;
  const react = useHomeGroupReact(match.id);
  const faces = useFaceTaps(react);
  const move = match.lastMove;
  const actionLabel = nudgeTarget
    ? TODAY_COPY.groupNudge(nudgeTarget.displayName)
    : everyoneDone
      ? TODAY_COPY.groupOpenBoard
      : copy.actionLabel;

  useEffect(() => {
    if (faces.toast.message) {
      onToast(faces.toast.message);
    }
  }, [faces.toast.message, onToast]);

  function act() {
    if (nudgeTarget) {
      faces.onTapFace(nudgeTarget);
      return;
    }

    if (everyoneDone) {
      onOpen();
      return;
    }

    onAct(action.session);
  }

  return (
    <>
      <DeckCardFrame
        accessibilityHint="Opens the group's board"
        accessibilityLabel={copy.headline}
        fill={deckCards[kind]}
        footer={
          <View style={styles.action}>
            <DeckButton label={actionLabel} onPress={act} testID={`home-group-act-${match.id}`} />
          </View>
        }
        onPress={onOpen}
        railColor={deckCards.hasToneRail ? tone : null}
        testID={`home-group-${match.id}`}
      >
        <View style={styles.head}>
          <DeckEyebrow
            corner={
              match.weekly
                ? `${WEEK_COPY.week(match.weekly.week)} · ${matchTimeLeft(race.endsAt, now)}`
                : matchTimeLeft(match.endsAt, now)
            }
            glyph={DECK_KIND_GLYPH[kind]}
            label={match.title}
            labelColor={deckCards.hasToneRail ? tone : undefined}
          />
          <Text numberOfLines={2} style={styles.title}>
            {copy.headline}
          </Text>
          {move ? (
            <View style={styles.presence} testID={`home-group-presence-${match.id}`}>
              <ProfileAvatar imageUri={move.image} name={move.displayName} size={PRESENCE_FACE} />
              <Text numberOfLines={1} style={styles.presenceText}>
                {move.displayName} · {minutesAgoLabel(move.movedAt, now)}
              </Text>
            </View>
          ) : null}
          {overall ? (
            <Text
              numberOfLines={1}
              style={styles.overall}
              testID={`home-group-overall-${match.id}`}
            >
              {overall}
            </Text>
          ) : null}
        </View>
        <View style={styles.roster}>
          <GroupRoster
            metric={race.metric}
            roster={race.roster}
            scoringMode={race.scoringMode}
            standings={race.standings}
          />
        </View>
      </DeckCardFrame>
      <NudgeSheet
        hasFailed={faces.hasNudgeFailed}
        isSending={faces.isSendingNudge}
        match={match}
        onClose={faces.closeNudge}
        onSend={faces.sendNudge}
        senderName={senderName}
        target={faces.nudgeTarget}
      />
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      color: theme.deckCards.text,
      fontSize: fontSize.xxl,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 34,
      marginTop: 14,
    },
    head: {
      flexShrink: 0,
    },
    presence: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 10,
    },
    presenceText: {
      flex: 1,
      color: theme.deckCards.subtext,
      fontSize: fontSize.meta,
    },
    overall: {
      color: theme.deckCards.text,
      fontSize: fontSize.meta,
      fontWeight: fontWeight.semibold,
      lineHeight: 18,
      marginTop: 8,
    },
    /** The roster gives way on a small phone; the title and the action do not. */
    roster: {
      flexShrink: 1,
      minHeight: 0,
      overflow: 'hidden',
      marginTop: 'auto',
      paddingTop: spacing.md,
    },
    action: {
      marginTop: 18,
    },
  });
