import type { ListLeaderboardOutput, MeOutput } from '@product/client';
import { spacing } from '@product/brand';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DeckNavButton, DeckNoteCard, DeckPushedPage } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { MEDAL_PODIUM, Podium } from '@/components/podium';
import { formatPoints } from '@/components/points';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { boardPodium, boardRows, boardStanding } from './board-rows';
import { BoardStandingBar } from './BoardStandingBar';
import { BOARD_COPY } from './constants/board';
import { HowTheBoardWorksSheet } from './HowTheBoardWorksSheet';
import { LeaderboardFace } from './LeaderboardFace';
import { LeaderboardGap, LeaderboardRow } from './LeaderboardRow';
import type { BoardStanding } from './types/board';
import { useShowOnBoard } from './useShowOnBoard';

/** This week only: the top three on the podium, the list, and your place at the foot. */
export function LeaderboardScreen() {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => apiClient.me() });
  const boardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => apiClient.listLeaderboard({ period: 'week' }),
  });
  const me = meQuery.data;
  const board = boardQuery.data;
  const showOnBoard = useShowOnBoard(me);
  const standing = board ? boardStanding(board, me?.showOnLeaderboard === false) : null;

  return (
    <DeckPushedPage
      footer={
        board && standing ? (
          <BoardStandingBar
            board={board}
            isShowing={showOnBoard.isPending}
            name={me?.name || BOARD_COPY.you}
            onShowMe={() => showOnBoard.mutate()}
            standing={standing}
          />
        ) : null
      }
      navRight={
        <DeckNavButton
          accessibilityLabel={BOARD_COPY.howItWorks}
          glyph="help"
          onPage
          onPress={() => setIsHelpOpen(true)}
          testID="leaderboard-help"
        />
      }
      onBack={() => goBackOrHome('/(tabs)/profile')}
      onPullRefresh={() => Promise.all([meQuery.refetch(), boardQuery.refetch()])}
      subtitle={BOARD_COPY.resets}
      testID="leaderboard-screen"
      title={BOARD_COPY.title}
    >
      <BoardBody
        board={board}
        isPending={boardQuery.isPending}
        me={me}
        onRetry={() => void boardQuery.refetch()}
        standing={standing}
      />
      {isHelpOpen ? (
        <HowTheBoardWorksSheet
          onClose={() => setIsHelpOpen(false)}
          publicName={me?.displayName ?? ''}
        />
      ) : null}
    </DeckPushedPage>
  );
}

interface BoardBodyProps {
  board: ListLeaderboardOutput | undefined;
  me: MeOutput | undefined;
  standing: BoardStanding | null;
  isPending: boolean;
  onRetry: () => void;
}

function BoardBody({ board, me, standing, isPending, onRetry }: BoardBodyProps) {
  if (isPending) {
    return (
      <View style={styles.loader}>
        <Loader />
      </View>
    );
  }

  if (!board || !standing) {
    return (
      <DeckNoteCard
        action={{ label: BOARD_COPY.tryAgain, onPress: onRetry, testID: 'leaderboard-retry' }}
        body={BOARD_COPY.failedBody}
        glyph="offline"
        testID="leaderboard-error"
        title={BOARD_COPY.failedTitle}
      />
    );
  }

  if (board.entries.length === 0) {
    return (
      <DeckNoteCard
        body={BOARD_COPY.emptyBody}
        glyph="trophy"
        isOutlined
        testID="leaderboard-empty"
        title={BOARD_COPY.emptyTitle}
      />
    );
  }

  const yourName = me?.name || BOARD_COPY.you;

  return (
    <View>
      <Podium
        colors={MEDAL_PODIUM}
        places={boardPodium(board).map((entry) => {
          const name = entry.isCurrentUser ? BOARD_COPY.you : entry.displayName;
          return {
            key: String(entry.rank),
            rank: entry.rank,
            name,
            isYou: entry.isCurrentUser,
            score: entry.points,
            scoreLabel: `${formatPoints(entry.points)} ${BOARD_COPY.points}`,
            accessibilityLabel: `${entry.rank}. ${name}, ${entry.points} points`,
            testID: `leaderboard-row-${entry.rank}`,
            renderFace: (size, color) => (
              <LeaderboardFace
                isYou={entry.isCurrentUser}
                name={entry.isCurrentUser ? yourName : entry.displayName}
                ringColor={color.front}
                size={size}
              />
            ),
          };
        })}
        testID="leaderboard-podium"
      />
      {boardRows(board, standing).map((row, index) =>
        row.kind === 'gap' ? (
          <LeaderboardGap key={row.key} />
        ) : (
          <LeaderboardRow
            entry={row.entry}
            isFirst={index === 0}
            key={row.entry.rank}
            yourName={yourName}
          />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    marginTop: spacing.xl,
  },
});
