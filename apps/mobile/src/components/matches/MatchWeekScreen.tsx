import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, Redirect, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { DeckNoteCard, DeckPageNav } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { markMatchWeekSeen } from '@/lib/seen-match-results';
import { GroupPage } from './GroupPage';
import { BOARD_COPY, GROUPS_COPY } from './match-copy';
import { ResultFlow } from './result/ResultFlow';
import { closedWeekBoard } from './week-round';

/** The ending, for the week that just closed. Plays once, then the board carries on. */
export function MatchWeekScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const matchQuery = useQuery({
    queryKey: ['matches', 'detail', matchId],
    queryFn: () => apiClient.getMatch({ matchId }),
  });
  const boardHref = `/matches/${matchId}` as Href;
  const board = matchQuery.data ? closedWeekBoard(matchQuery.data) : null;
  const week = board?.weekInfo.week ?? null;

  useEffect(() => {
    if (week === null) {
      return;
    }

    void markMatchWeekSeen(matchId, week).then(() =>
      queryClient.setQueryData(['matches', 'week-seen', matchId, week], true),
    );
  }, [matchId, queryClient, week]);

  if (matchQuery.isPending) {
    return <ScreenLoader testID="match-week-loading" />;
  }

  const close = () => router.replace(boardHref);

  if (!matchQuery.data) {
    return (
      <GroupPage nav={<DeckPageNav isClose onBack={close} />} testID="match-week-missing">
        <DeckNoteCard
          action={{ label: GROUPS_COPY.tryAgain, onPress: () => void matchQuery.refetch() }}
          body={GROUPS_COPY.loadFailedBody}
          glyph="offline"
          title={BOARD_COPY.loadFailedTitle}
        />
      </GroupPage>
    );
  }

  if (!board) {
    return <Redirect href={boardHref} />;
  }

  return <ResultFlow board={board} key={week} onClose={close} />;
}
