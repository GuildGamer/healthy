import type { MatchBoard } from '@product/client';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckButton, DeckSheetMessage } from '@/components/deck';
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
import {
  DOCK_BUTTON_SIZE,
  DOCK_MIN_FOOT,
  NAV_HEIGHT,
  NAV_TOP_GAP,
  NAV_TOUCH_ROOM,
} from './constants';
import { podiumTimes } from './landing-motion';
import { NobodyScored } from './NobodyScored';
import { finishers, type ResultStep } from './result-plan';
import type { ResultTapDirection } from './result-taps';
import { ResultBoard } from './ResultBoard';
import { ResultDock, ResultIconButton } from './ResultDock';
import { ResultNav } from './ResultNav';
import { ResultStage } from './ResultStage';
import { ResultTapZone } from './ResultTapZone';
import { stageColorsFor } from './stage-colors';
import { useResultSteps } from './useResultSteps';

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
  const { step, next, index, total, badges, advance, goBack } = useResultSteps({
    board,
    canEarnBadges: week === null,
    isStill,
  });
  const [isRerunOpen, setIsRerunOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const group = groupToneFor(theme, board);
  const stage = stageColorsFor(theme, group);
  const isOnTone = step === 'place' || step === 'badge';
  const quietFill = isOnTone ? stage.button : colors.surfaceRaised;
  const scored = finishers(board.standings);
  const cards = resultShareCards(board, badges);
  useWinMoment(scored[0]?.isYou ?? false, podiumTimes(scored.length).hit, isStill);

  function takeTap(direction: ResultTapDirection) {
    if (isSharing || isRerunOpen) {
      return;
    }

    if (direction === 'back') {
      goBack();
      return;
    }

    advance();
  }

  return (
    <GestureHandlerRootView style={styles.screen} testID="match-result-screen">
      {step === 'board' ? (
        <ResultBoard
          board={board}
          isCrewSaved={rerun.isCrewSaved}
          onSaveCrew={() => rerun.saveCrew()}
          onTap={takeTap}
        />
      ) : (
        <ResultTapZone
          bottomInset={Math.max(insets.bottom, DOCK_MIN_FOOT) + DOCK_BUTTON_SIZE}
          onTap={takeTap}
          style={styles.page}
          testID="match-result-tap"
          topInset={insets.top + NAV_TOP_GAP + NAV_HEIGHT + NAV_TOUCH_ROOM}
        >
          {step === 'nobody' ? (
            <NobodyScored board={board} />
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
        </ResultTapZone>
      )}
      <View style={[styles.nav, { top: insets.top + NAV_TOP_GAP }]}>
        <ResultNav
          activeColor={colors.text}
          idleColor={isOnTone ? stage.idle : colors.border}
          onClose={onClose}
          step={index + 1}
          total={total}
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
    page: {
      flex: 1,
    },
    nav: {
      position: 'absolute',
      left: 0,
      right: 0,
    },
  });
