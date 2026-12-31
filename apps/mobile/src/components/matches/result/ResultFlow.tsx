import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Confetti } from '@/components/celebration';
import { DeckButton, DeckSheetMessage } from '@/components/deck';
import { apiClient } from '@/lib/api';
import { playMilestoneHaptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { groupToneFor } from '../group-tone';
import { RESULT_COPY } from '../match-copy';
import { RunItBackSheet } from '../RunItBackSheet';
import { useRunItBack } from '../useRunItBack';
import { WINNER_LANDED_MS, ZOOM_MS } from './constants';
import { NobodyScored } from './NobodyScored';
import { finishers, type ResultStep, resultSteps } from './result-plan';
import { ResultBoard } from './ResultBoard';
import { ResultDock, ResultIconButton } from './ResultDock';
import { ResultNav } from './ResultNav';
import { useResultShare } from './ResultShare';
import { ResultStage } from './ResultStage';
import { stageColorsFor } from './stage-colors';
import { useContestBadges } from './useContestBadges';

const NEXT_LABEL: Partial<Record<ResultStep, string>> = {
  place: RESULT_COPY.seeHowYouDid,
  badge: RESULT_COPY.seeWhatYouWon,
  board: RESULT_COPY.seeEveryone,
};

/** The ending, one tap at a time: who took it, how you did, where everyone finished. */
export function ResultFlow({ board, onClose }: { board: MatchBoard; onClose: () => void }) {
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isStill = useReduceMotion();
  const rerun = useRunItBack(board);
  const share = useResultShare(board);
  const [index, setIndex] = useState(0);
  const freshBadges = useContestBadges(board.id, index === 0);
  const [heldBadges, setHeldBadges] = useState<readonly BadgePendingEvent[]>([]);
  const [isRerunOpen, setIsRerunOpen] = useState(false);

  // What you are handed is settled by the first tap; a late answer changes nothing on screen.
  const badges = index === 0 ? freshBadges : heldBadges;
  const steps = resultSteps(board, badges.length > 0);
  const step = steps[index] ?? 'podium';
  const next = steps[index + 1];
  const group = groupToneFor(theme, board);
  const stage = stageColorsFor(theme, group);
  const isOnTone = step === 'place' || step === 'badge';
  const quietFill = isOnTone ? stage.button : colors.surfaceRaised;
  const winBurst = useWinMoment(finishers(board.standings)[0]?.isYou ?? false, isStill);

  function advance() {
    if (index === 0) {
      setHeldBadges(freshBadges);
    }
    if (next === 'badge') {
      setTimeout(() => void playMilestoneHaptic(), isStill ? 0 : ZOOM_MS);
      // Seen here, so it is not handed over a second time on the way out.
      void apiClient.badges
        .markSeen({ eventIds: badges.map((event) => event.id) })
        .catch(() => undefined);
    }
    setIndex(index + 1);
  }

  function openShare() {
    const [badge] = badges;
    if (step !== 'badge' || !badge) {
      share.open();
      return;
    }

    router.push({
      pathname: '/badges/share',
      params: {
        badgeId: badge.badgeId,
        level: String(badge.level),
        moment: 'unlock',
        contestMetric: board.metric,
      },
    } as unknown as Href);
  }

  return (
    <View style={styles.screen} testID="match-result-screen">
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
          isStill={isStill}
          view={step}
        />
      )}
      <Confetti
        burstKey={winBurst}
        colors={[colors.accent, group.tone]}
        origin={{ x: width / 2, y: height * 0.45 }}
        testID="match-result-confetti"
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
          rerun.hasCrewSaveFailed ? (
            <DeckSheetMessage message={RESULT_COPY.crewSaveFailed} />
          ) : share.hasFailed ? (
            <DeckSheetMessage message={RESULT_COPY.shareFailed} />
          ) : null
        }
      >
        {next ? (
          <DeckButton
            isFlexible
            label={NEXT_LABEL[next] ?? RESULT_COPY.seeEveryone}
            onPress={advance}
            testID="match-result-next"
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
        {step === 'nobody' || (step === 'podium' && next) ? null : (
          <ResultIconButton
            disabled={share.isBusy}
            fill={quietFill}
            glyph="share"
            ink={colors.text}
            label={step === 'badge' ? RESULT_COPY.shareBadge : RESULT_COPY.shareResult}
            onPress={openShare}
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
      {share.node}
    </View>
  );
}

/** Your win is felt once, as your block lands. */
function useWinMoment(youWon: boolean, isStill: boolean): number {
  const [burst, setBurst] = useState(0);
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
        if (!isStill) {
          setBurst(1);
        }
      },
      isStill ? 0 : WINNER_LANDED_MS,
    );
    return () => clearTimeout(timer);
  }, [isStill, youWon]);

  return burst;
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
