import type { MatchBoard, MatchReactionKind } from '@product/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { apiClient } from '@/lib/api';
import {
  LIVE_GROUPS_QUERY_KEY,
  PAST_GROUPS_SUMMARY_QUERY_KEY,
} from '@/lib/home-bootstrap';

/** The board, and the three things a member can do to it besides playing. */
export function useGroupBoard(matchId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const detailKey = ['matches', 'detail', matchId];
  const matchQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => apiClient.getMatch({ matchId }),
  });

  async function refreshGroupLists() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['matches', 'mine'] }),
      queryClient.invalidateQueries({ queryKey: LIVE_GROUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: PAST_GROUPS_SUMMARY_QUERY_KEY }),
    ]);
  }

  async function showBoard(board: MatchBoard) {
    queryClient.setQueryData(detailKey, board);
    await refreshGroupLists();
  }

  const cancel = useMutation({
    mutationFn: () => apiClient.cancelMatch({ matchId }),
    onSuccess: showBoard,
  });

  const leave = useMutation({
    mutationFn: () => apiClient.leaveMatch({ matchId }),
    onSuccess: async (list) => {
      queryClient.setQueryData(['matches', 'mine'], list);
      queryClient.setQueryData(LIVE_GROUPS_QUERY_KEY, list.live);
      await queryClient.invalidateQueries({ queryKey: PAST_GROUPS_SUMMARY_QUERY_KEY });
      router.replace('/(tabs)/challenges');
    },
  });

  const react = useMutation({
    mutationFn: (input: { toUserId: string; kind: MatchReactionKind }) =>
      apiClient.reactToMatchMember({ matchId, ...input }),
    onSuccess: showBoard,
  });

  return { matchQuery, cancel, leave, react };
}
