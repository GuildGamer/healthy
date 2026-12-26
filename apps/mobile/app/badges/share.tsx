import { isPoseMetric } from '@product/contract/match-board';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgeShareScreen } from '@/components/badges/BadgeShareScreen';
import type { BadgeLevel } from '@/components/badges';
import { parseBadgeShareMoment } from '@/components/badges/badge-share-content';
import { useSession } from '@/lib/auth-client';

export default function BadgeShareRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{
    badgeId?: string;
    level?: string;
    contestMetric?: string;
    moment?: string;
  }>();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!params.badgeId) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <BadgeShareScreen
      contestMetric={parseContestMetric(params.contestMetric)}
      level={parseLevel(params.level)}
      moment={parseBadgeShareMoment(params.moment)}
      badgeId={params.badgeId}
    />
  );
}

function parseLevel(value: string | undefined): BadgeLevel {
  if (value === '1' || value === '2' || value === '3') {
    return Number(value) as BadgeLevel;
  }

  return 0;
}

function parseContestMetric(value: string | undefined) {
  if (value === 'walk' || (value && isPoseMetric(value))) {
    return value;
  }

  return undefined;
}
