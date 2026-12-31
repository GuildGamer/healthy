import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckButton, DeckSheetMessage } from '@/components/deck';
import { apiClient } from '@/lib/api';
import { playMilestoneHaptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { groupToneFor } from '../group-tone';
import { RESULT_COPY, WEEK_COPY } from '../match-copy';
import { isWeekBoard } from '../week-round';
import { RunItBackSheet } from '../RunItBackSheet';
import { useRunItBack } from '../useRunItBack';
import { resultShareCards } from '../share-cards/result-share-cards';
import { ResultSharePicker } from '../share-cards/ResultSharePicker';
import { BADGE_LANDS_MS, podiumTimes } from './landing-motion';
import { NobodyScored } from './NobodyScored';
import { finishers, type ResultStep, resultSteps } from './result-plan';
import { ResultBoard } from './ResultBoard';
import { ResultDock, ResultIconButton } from './ResultDock';
import { ResultNav } from './ResultNav';
import { ResultStage } from './ResultStage';
import { ResultTapZones } from './ResultTapZones';
import { stageColorsFor } from './stage-colors';
import { useContestBadges } from './useContestBadges';

const NEXT_LABEL: Partial<Record<ResultStep, string>> = {
  place: RESULT_COPY.seeHowYouDid,
  badge: RESULT_COPY.seeWhatYouWon,
  board: RESULT_COPY.seeEveryone,
};

/** The ending, one tap at a time: who took it, how you did, where everyone finished. */
export function ResultFlow({ board, onClose }: { board: MatchBoard; onClose: () => void }) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const isStill = useReduceMotion();
  const rerun = useRunItBack(board);
  const week = isWeekBoard(board) ? board.weekInfo.week : null;
  const [index, setIndex] = useState(0);
  const freshBadges = useContestBadges(board.id, index === 0 && week === null);
  const [heldBadges, setHeldBadges] = useState<readonly BadgePendingEvent[]>([]);
  const [isRerunOpen, setIsRerunOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // What you are handed is settled by the first tap; a late answer changes nothing on screen.
  const badges = index === 0 ? freshBadges : heldBadges;
  const steps = resultSteps(board, badges.length > 0);
  const step = steps[index] ?? 'podium';
  const next = steps[index + 1];
  const group = groupToneFor(theme, board);
  const stage = stageColorsFor(theme, group);
  const isOnTone = step === 'place' || step === 'badge';
  const quietFill = isOnTone ? stage.button : colors.surfaceRaised;
  const scored = finishers(board.standings);
  const cards = resultShareCards(board, badges);
  useWinMoment(scored[0]?.isYou ?? false, podiumTimes(scored.length).hit, isStill);

  function advance() {
    if (index === 0) {
      setHeldBadges(freshBadges);
    }
    if (next === 'badge') {
      setTimeout(() => void playMilestoneHaptic(), isStill ? 0 : BADGE_LANDS_MS);
      // Seen here, so it is not handed over a second time on the way out.
      void apiClient.badges
        .markSeen({ eventIds: badges.map((event) => event.id) })
        .catch(() => undefined);
    }
    setIndex(index + 1);
  }

  function retreat() {
    if (index === 0) {
      return;
    }

    setIndex(index - 1);
  }

  function goNext() {
    if (!next) {
      return;
    }

    advance();
  }

  const tapsEnabled = steps.length > 1 && !isSharing && !isRerunOpen;

  return (
    <GestureHandlerRootView style={styles.screen} testID="match-result-screen">
      {step === 'nobody' ? (
        <NobodyScored board={board} />
      ) : step === 'board' ? (
        <ResultBoard
          board={board}
          isCrewSaved={rerun.isCrewSaved}
          onSaveCrew={() => rerun.saveCrew()}
        />
      ) : (
        <ResultStage
          badges={badges}
          board={board}
          colors={stage}
          group={group}
          hasConfetti={week === null}
          isStill={isStill}
          view={step}
        />
      )}
      <ResultTapZones
        edgeOnly={step === 'board'}
        enabled={tapsEnabled}
        onBack={retreat}
        onNext={goNext}
      />
      <View style={[styles.nav, { top: insets.top + 8 }]}>
        <ResultNav
          activeColor={colors.text}
          idleColor={isOnTone ? stage.idle : colors.border}
          onClose={onClose}
          step={index + 1}
          total={steps.length}
        />
      </View>
      <ResultDock
        notice={
          rerun.hasCrewSaveFailed ? <DeckSheetMessage message={RESULT_COPY.crewSaveFailed} /> : null
        }
      >
        {next ? (
          <DeckButton
            isFlexible
            label={NEXT_LABEL[next] ?? RESULT_COPY.seeEveryone}
            onPress={advance}
            testID="match-result-next"
          />
        ) : week !== null ? (
          <DeckButton
            isFlexible
            label={WEEK_COPY.startWeek(week + 1)}
            onPress={onClose}
            testID="match-start-week"
          />
        ) : (
          <DeckButton
            glyph="repeat"
            isFlexible
            label={RESULT_COPY.runItBack}
            onPress={() => setIsRerunOpen(true)}
            testID="match-run-it-back"
          />
        )}
        {!next && step !== 'board' && step !== 'nobody' && board.canSaveCrew ? (
          <ResultIconButton
            disabled={rerun.isCrewSaved}
            fill={quietFill}
            glyph={rerun.isCrewSaved ? 'check' : 'bookmark'}
            ink={colors.text}
            label={rerun.isCrewSaved ? RESULT_COPY.crewSaved : RESULT_COPY.saveCrewForNext}
            onPress={() => rerun.saveCrew()}
            testID="match-save-crew"
          />
        ) : null}
        {cards.length === 0 || (step === 'podium' && next) ? null : (
          <ResultIconButton
            fill={quietFill}
            glyph="share"
            ink={colors.text}
            label={step === 'badge' ? RESULT_COPY.shareBadge : RESULT_COPY.shareResult}
            onPress={() => setIsSharing(true)}
            testID="match-result-share"
          />
        )}
      </ResultDock>
      <RunItBackSheet
        board={board}
        hasFailed={rerun.hasRerunFailed}
        isBusy={rerun.isBusy}
        onChange={rerun.change}
        onClose={() => setIsRerunOpen(false)}
        onStart={rerun.start}
        visible={isRerunOpen}
      />
      {isSharing ? (
        <ResultSharePicker board={board} cards={cards} onClose={() => setIsSharing(false)} />
      ) : null}
    </GestureHandlerRootView>
  );
}

/** Your win is felt once, as your block lands. The confetti is on the stage. */
function useWinMoment(youWon: boolean, landsAt: number, isStill: boolean): void {
  const hasPlayed = useRef(false);

  useEffect(() => {
    if (!youWon || hasPlayed.current) {
      return;
    }

    const timer = setTimeout(
      () => {
        hasPlayed.current = true;
        void playMilestoneHaptic();
        void playSound('win');
      },
      isStill ? 0 : landsAt,
    );
    return () => clearTimeout(timer);
  }, [isStill, landsAt, youWon]);
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      overflow: 'hidden',
      backgroundColor: theme.colors.background,
    },
    nav: {
      position: 'absolute',
      left: 0,
      right: 0,
    },
  });
