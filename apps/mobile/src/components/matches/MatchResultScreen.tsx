import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { DeckNoteCard, DeckPageNav } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { openPendingBadgeAnnouncement } from '@/lib/open-pending-badges';
import { markMatchResultSeen } from '@/lib/seen-match-results';
import { GroupPage } from './GroupPage';
import { BOARD_COPY, GROUPS_COPY } from './match-copy';
import { ResultFlow } from './result/ResultFlow';

/** Plays once, the first time a finished group is opened. Closing it leaves the board as the record. */
export function MatchResultScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const matchQuery = useQuery({
    queryKey: ['matches', 'detail', matchId],
    queryFn: () => apiClient.getMatch({ matchId }),
  });

  useEffect(() => {
    void markMatchResultSeen(matchId).then(() =>
      queryClient.setQueryData(['matches', 'result-seen', matchId], true),
    );
  }, [matchId, queryClient]);

  const close = () => {
    void openPendingBadgeAnnouncement().then((opened) => {
      if (!opened) {
        router.replace(`/matches/${matchId}`);
      }
    });
  };

  if (matchQuery.isPending) {
    return <ScreenLoader testID="match-result-loading" />;
  }

  if (!matchQuery.data) {
    return (
      <GroupPage nav={<DeckPageNav isClose onBack={close} />} testID="match-result-missing">
        <DeckNoteCard
          action={{ label: GROUPS_COPY.tryAgain, onPress: () => void matchQuery.refetch() }}
          body={GROUPS_COPY.loadFailedBody}
          glyph="offline"
          title={BOARD_COPY.loadFailedTitle}
        />
      </GroupPage>
    );
  }

  return <ResultFlow board={matchQuery.data} onClose={close} />;
}
