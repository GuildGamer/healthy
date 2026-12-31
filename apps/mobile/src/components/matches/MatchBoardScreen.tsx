import type { MatchBoard, MatchStanding } from '@product/client';
import { matchTimeLeft } from '@product/contract/match-board';
import { useQuery } from '@tanstack/react-query';
import { type Href, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Confetti } from '@/components/celebration';
import {
  DeckNavButton,
  DeckNoteCard,
  DeckPageNav,
  DeckSegmented,
  DeckToast,
} from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { ProfilePhotoPreviewModal } from '@/components/profile/ProfilePhotoPreviewModal';
import { ShareDestinationSheet } from '@/components/share';
import { goBackOrHome } from '@/lib/go-back';
import { liveGroupsQueryOptions } from '@/lib/home-bootstrap';
import { usePendingSync } from '@/lib/pending-sync-store';
import { hasSeenMatchResult, hasSeenMatchWeek } from '@/lib/seen-match-results';
import { podiumStandings } from './board-lead';
import { BoardDock } from './BoardDock';
import type { BoardFaceHandlers } from './BoardFace';
import { BoardHero } from './BoardHero';
import { BoardList } from './BoardList';
import { BoardOptionsSheet } from './BoardOptionsSheet';
import { BoardPodium } from './BoardPodium';
import { GroupBoardPreview } from './GroupBoardPreview';
import { GroupPage } from './GroupPage';
import { groupTitle } from './group-today';
import { BOARD_COPY, GROUPS_COPY, MATCH_MODE_LABEL, WEEK_COPY } from './match-copy';
import { NudgeSheet } from './NudgeSheet';
import { inviteSharePayload } from './share-match-link';
import { useFaceTaps } from './useFaceTaps';
import { useGroupBoard } from './useGroupBoard';
import { useGroupBoardMoments } from './useGroupBoardMoments';
import { closedWeekBoard, isWeekBoard, liveWeekBoard, weekListItem } from './week-round';
import { useTheme } from '@/theme';

const BACK_HREF = '/(tabs)/challenges';

type BoardView = 'week' | 'overall';

/** Only a contest played in weeks has two boards to choose from. */
const BOARD_VIEWS: readonly { id: BoardView; label: string }[] = [
  { id: 'week', label: WEEK_COPY.thisWeek },
  { id: 'overall', label: WEEK_COPY.allWeeks },
];

/** The first open after a group ends is its result; after that, the board is the record. */
function useIsResultUnseen(match: MatchBoard | undefined): boolean | null {
  const isFinished = match?.status === 'completed';
  const seenQuery = useQuery({
    queryKey: ['matches', 'result-seen', match?.id],
    queryFn: () => hasSeenMatchResult(match?.id ?? ''),
    enabled: isFinished,
  });

  if (!isFinished) {
    return false;
  }

  return seenQuery.data === undefined ? null : !seenQuery.data;
}

/** The first open after a week closes is that week's summary. */
function useIsWeekUnseen(match: MatchBoard | undefined): boolean | null {
  const week = match ? (closedWeekBoard(match)?.weekInfo.week ?? null) : null;
  const seenQuery = useQuery({
    queryKey: ['matches', 'week-seen', match?.id, week],
    queryFn: () => hasSeenMatchWeek(match?.id ?? '', week ?? 0),
    enabled: week !== null,
  });

  if (week === null) {
    return false;
  }

  return seenQuery.data === undefined ? null : !seenQuery.data;
}

export function MatchBoardScreen({ matchId }: { matchId: string }) {
  const { matchQuery, cancel, leave, react } = useGroupBoard(matchId);
  const isResultUnseen = useIsResultUnseen(matchQuery.data);
  const isWeekUnseen = useIsWeekUnseen(matchQuery.data);
  const liveGroupsQuery = useQuery({
    ...liveGroupsQueryOptions(),
    enabled: false,
  });
  const cachedGroup = liveGroupsQuery.data?.find((item) => item.id === matchId);

  if (matchQuery.isPending) {
    if (cachedGroup) {
      return <GroupBoardPreview item={weekListItem(cachedGroup)} />;
    }

    return <ScreenLoader testID="match-board-loading" />;
  }

  if (isResultUnseen === null || isWeekUnseen === null) {
    return <ScreenLoader testID="match-board-loading" />;
  }

  if (!matchQuery.data || matchQuery.isError) {
    return (
      <GroupPage
        nav={<DeckPageNav onBack={() => goBackOrHome(BACK_HREF)} />}
        testID="match-board-missing"
      >
        <DeckNoteCard
          action={{ label: GROUPS_COPY.tryAgain, onPress: () => void matchQuery.refetch() }}
          body={GROUPS_COPY.loadFailedBody}
          glyph="offline"
          title={BOARD_COPY.loadFailedTitle}
        />
      </GroupPage>
    );
  }

  if (isResultUnseen) {
    return <Redirect href={`/matches/${matchId}/result`} />;
  }

  if (isWeekUnseen) {
    return <Redirect href={`/matches/${matchId}/week` as Href} />;
  }

  return (
    <LiveBoard
      actions={{ cancel, leave, react }}
      match={matchQuery.data}
      onRefresh={() => matchQuery.refetch()}
    />
  );
}

/** "Best set · 3 days left", or "Week 2 of 4 · 2 days left" */
function boardSubtitle(match: MatchBoard): string {
  if (isWeekBoard(match)) {
    const { week, weekCount } = match.weekInfo;
    return `${WEEK_COPY.weekOf(week, weekCount)} · ${matchTimeLeft(match.endsAt)}`;
  }

  const when = {
    open: matchTimeLeft(match.endsAt),
    completed: BOARD_COPY.ended,
    cancelled: BOARD_COPY.cancelled,
  }[match.status];
  return `${MATCH_MODE_LABEL[match.scoringMode]} · ${when}`;
}

type BoardActions = Pick<ReturnType<typeof useGroupBoard>, 'cancel' | 'leave' | 'react'>;

function LiveBoard({
  match,
  actions,
  onRefresh,
}: {
  match: MatchBoard;
  actions: BoardActions;
  onRefresh: () => Promise<unknown>;
}) {
  const router = useRouter();
  const params = useLocalSearchParams<{ shareInvite?: string }>();
  const cheerSentRef = useRef<(standing: MatchStanding) => void>(() => undefined);
  const faces = useFaceTaps(actions.react, {
    onCheerSent: (standing) => cheerSentRef.current(standing),
  });
  const showMomentToast = useCallback(
    (message: string) => faces.toast.show(message),
    [faces.toast],
  );
  const week = liveWeekBoard(match);
  const [view, setView] = useState<BoardView>('week');
  const shown = view === 'week' && week ? week : match;
  // Always the same race, so changing tabs never reads as somebody passing you.
  const moments = useGroupBoardMoments(week ?? match, showMomentToast);
  cheerSentRef.current = moments.onCheerSent;
  const { colors } = useTheme();
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const isOpen = match.status === 'open';
  const isWaiting = isOpen && match.participantCount === 1;
  const canShare = isOpen && match.participantCount < match.participantCap;
  const you = match.standings.find((row) => row.isYou);
  const invitePayload = useMemo(
    () =>
      inviteSharePayload({
        url: match.inviteUrl,
        hostScore: you?.score ?? match.yourScore,
        hostTitle: match.hostTitle,
        metric: match.metric,
        scoringMode: match.scoringMode,
        endsAt: match.endsAt,
      }),
    [match, you?.score],
  );

  useEffect(() => {
    if (params.shareInvite !== '1') {
      return;
    }
    setIsShareOpen(true);
    router.setParams({ shareInvite: undefined });
  }, [params.shareInvite, router]);

  const sync = usePendingSync();
  const pendingBonus = sync.pendingCountByMatchId.get(match.id) ?? 0;
  const places = isWaiting ? [] : podiumStandings(shown.standings);
  const hasPodium = places.length > 0;
  const faceHandlers: BoardFaceHandlers = {
    isOpen,
    onTapFace: faces.onTapFace,
    onPreviewPhoto: setPreviewUri,
    bumpKeys: moments.faceBumpKeys,
    pulseKeys: moments.facePulseKeys,
  };

  function openMember(userId: string) {
    router.push({
      pathname: '/matches/[matchId]/member/[userId]',
      params: { matchId: match.id, userId },
    } as unknown as Href);
  }

  const openShare = () => setIsShareOpen(true);

  function stepAway(isHost: boolean) {
    const onError = () =>
      faces.toast.show(isHost ? BOARD_COPY.cancelFailed : BOARD_COPY.leaveFailed);
    if (isHost) {
      actions.cancel.mutate(undefined, { onError });
      return;
    }

    actions.leave.mutate(undefined, { onError });
  }

  function confirmStepAway() {
    setIsOptionsOpen(false);
    const isHost = you?.isHost ?? false;
    Alert.alert(
      isHost ? BOARD_COPY.cancelConfirmTitle : BOARD_COPY.leaveConfirmTitle,
      isHost ? BOARD_COPY.cancelConfirmBody : BOARD_COPY.leaveConfirmBody,
      [
        { text: BOARD_COPY.keep, style: 'cancel' },
        {
          text: isHost ? BOARD_COPY.cancelGroup : BOARD_COPY.leaveGroup,
          style: 'destructive',
          onPress: () => stepAway(isHost),
        },
      ],
    );
  }

  return (
    <View style={styles.screen}>
      <Confetti
        burstKey={moments.confetti.burstKey}
        colors={
          moments.confetti.useStreakColors
            ? [colors.streak, colors.primary]
            : [colors.primary, colors.accent]
        }
        kind={moments.confetti.kind}
        testID="match-board-confetti"
      />
      <GroupPage
        dock={
          isOpen || match.status === 'completed' ? (
            <BoardDock
              isWaiting={isWaiting}
              match={match}
              race={shown}
              waitingReps={pendingBonus}
              onAct={(session) =>
                router.navigate(session ? `/matches/${match.id}/${session}` : BACK_HREF)
              }
              onSeeResult={() => router.push(`/matches/${match.id}/result`)}
              onShare={openShare}
            />
          ) : undefined
        }
        nav={
          <DeckPageNav
            onBack={() => goBackOrHome(BACK_HREF)}
            // Without a podium the colour card below carries the name.
            subtitle={hasPodium ? boardSubtitle(shown) : undefined}
            title={hasPodium ? groupTitle(match.standings, match) : undefined}
            right={
              <BoardNavActions
                canShare={canShare}
                isOpen={isOpen}
                onMore={() => setIsOptionsOpen(true)}
                onShare={openShare}
              />
            }
          />
        }
        tabs={
          week && !isWaiting ? (
            <DeckSegmented
              onSelect={setView}
              options={BOARD_VIEWS}
              selected={view}
              testID="match-board-view"
            />
          ) : undefined
        }
        onPullRefresh={onRefresh}
        testID="match-board-screen"
      >
        {hasPodium ? (
          <BoardPodium
            handlers={faceHandlers}
            match={shown}
            onOpenMember={openMember}
            pendingBonus={pendingBonus}
            places={places}
          />
        ) : (
          <BoardHero isWaiting={isWaiting} match={shown} />
        )}
        {isWaiting ? null : (
          <BoardList
            handlers={faceHandlers}
            onOpenMember={openMember}
            pendingBonus={pendingBonus}
            rows={shown.standings.filter((row) => !places.includes(row))}
            rules={shown}
            yourRankPopKey={moments.yourRankPopKey}
          />
        )}
      </GroupPage>

      <BoardOptionsSheet
        canShare={canShare}
        isHost={you?.isHost ?? false}
        onClose={() => setIsOptionsOpen(false)}
        onShare={() => {
          setIsOptionsOpen(false);
          openShare();
        }}
        onVerifyClip={() => {
          setIsOptionsOpen(false);
          router.push('/v/new' as Href);
        }}
        onStepAway={confirmStepAway}
        visible={isOptionsOpen}
      />
      <ShareDestinationSheet
        onClose={() => setIsShareOpen(false)}
        payload={invitePayload}
        testID="match-share-destination-sheet"
        visible={isShareOpen}
      />
      <NudgeSheet
        hasFailed={faces.hasNudgeFailed}
        isSending={faces.isSendingNudge}
        match={match}
        onClose={faces.closeNudge}
        onSend={faces.sendNudge}
        senderName={you?.displayName ?? BOARD_COPY.you}
        target={faces.nudgeTarget}
      />
      {previewUri ? (
        <ProfilePhotoPreviewModal
          imageUri={previewUri}
          onClose={() => setPreviewUri(null)}
          visible
        />
      ) : null}
      {faces.toast.message ? (
        <DeckToast
          message={faces.toast.message}
          onDismiss={faces.toast.hide}
          testID="match-board-toast"
        />
      ) : null}
    </View>
  );
}

function BoardNavActions({
  isOpen,
  canShare,
  onShare,
  onMore,
}: {
  isOpen: boolean;
  canShare: boolean;
  onShare: () => void;
  onMore: () => void;
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <View style={styles.navActions}>
      {canShare ? (
        <DeckNavButton
          accessibilityLabel={BOARD_COPY.shareLink}
          glyph="share"
          onPage
          onPress={onShare}
          testID="match-nav-share"
        />
      ) : null}
      <DeckNavButton
        accessibilityLabel={BOARD_COPY.more}
        glyph="more"
        onPage
        onPress={onMore}
        testID="match-nav-more"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  navActions: {
    flexDirection: 'row',
    gap: 8,
  },
});
