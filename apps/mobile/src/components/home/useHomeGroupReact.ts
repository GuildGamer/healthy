import type { MatchReactionKind } from '@product/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { HOME_BOOTSTRAP_QUERY_KEY, LIVE_GROUPS_QUERY_KEY } from '@/lib/home-bootstrap';

/** A cheer or nudge from Today's group card, with the same once-a-day rules as the board. */
export function useHomeGroupReact(matchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { toUserId: string; kind: MatchReactionKind }) =>
      apiClient.reactToMatchMember({ matchId, ...input }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: LIVE_GROUPS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: HOME_BOOTSTRAP_QUERY_KEY }),
      ]),
  });
}
