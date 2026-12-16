import type { CatalogChallenge, HealthCategory } from '@product/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { pickFirstRunSuggestions } from '@/lib/first-run-suggestions';

/** Only asks for the catalog while the day is empty. */
export function useFirstRunSuggestions(isDayEmpty: boolean, categories: readonly HealthCategory[]) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isStartingSet, setIsStartingSet] = useState(false);
  const catalogQuery = useQuery({
    queryKey: ['challenges', 'catalog'],
    queryFn: () => apiClient.listChallengeCatalog(),
    enabled: isDayEmpty,
  });

  const enrollMutation = useMutation({
    mutationFn: (challengeId: string) =>
      apiClient.setChallengeEnrollment({ challengeId, isEnrolled: true }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['challenges', 'today'] }),
        queryClient.invalidateQueries({ queryKey: ['challenges', 'catalog'] }),
      ]),
  });

  const catalog = catalogQuery.data?.challenges ?? [];
  const suggestions: CatalogChallenge[] = pickFirstRunSuggestions(catalog, categories);
  const pushups =
    catalog.find(
      (challenge) => challenge.capture.metric === 'pushups' && !challenge.isLocked,
    ) ?? null;

  async function startPushupSet() {
    if (!pushups) {
      router.push('/manage-challenges');
      return;
    }

    setIsStartingSet(true);
    try {
      if (!pushups.isEnrolled) {
        await enrollMutation.mutateAsync(pushups.challengeId);
      }
      router.push(`/challenge/${pushups.challengeId}/pose`);
    } finally {
      setIsStartingSet(false);
    }
  }

  return {
    suggestions,
    startPushupSet,
    isStartingSet,
    enroll: (challengeId: string) => enrollMutation.mutate(challengeId),
    isEnrolling: (challengeId: string) =>
      enrollMutation.isPending && enrollMutation.variables === challengeId,
  };
}
