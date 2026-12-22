import type { MatchMetric } from '@product/contract';
import type { Href } from 'expo-router';
import { anotherSetRoute, openPoseContestRoute } from '@/components/challenges/open-pose-contest';
import { apiClient } from '@/lib/api';

const TODAY_HREF = '/(tabs)' as Href;

/** Opens the matching set when Today has one; otherwise the day deck. */
export async function startSetHref(metric: MatchMetric | null): Promise<Href> {
  if (!metric) {
    return TODAY_HREF;
  }

  try {
    const [today, matches] = await Promise.all([
      apiClient.listTodayChallenges(),
      apiClient.listMyMatches(),
    ]);
    const contest = openPoseContestRoute(matches.live ?? [], metric);
    if (contest) {
      return contest as Href;
    }

    const occurrence = today.challenges.find((item) => item.capture.metric === metric);
    if (!occurrence) {
      return TODAY_HREF;
    }

    if (metric === 'walk') {
      return `/challenge/${occurrence.challengeId}` as Href;
    }

    if (occurrence.status === 'completed') {
      return anotherSetRoute(occurrence.challengeId, metric, matches.live ?? []) as Href;
    }

    return `/challenge/${occurrence.challengeId}` as Href;
  } catch {
    return TODAY_HREF;
  }
}
