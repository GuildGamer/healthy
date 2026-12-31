import type { DeviceMetric } from '@product/client';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SetSharePager } from '@/components/share';
import { apiClient } from '@/lib/api';
import { PROGRESS_COPY } from './constants/progress-copy';
import { openFriendChallenge, type StatsPeriod } from './metric-stats-route';
import { metricPeriodShareText } from './period-totals';
import { metricCardContent } from './progress-cards';
import { ProgressShareFrame } from './ProgressShareFrame';

/** Share one activity's total: the same cards and the same picking as a single set. */
export function MetricShareScreen({
  metric,
  period,
}: {
  metric: DeviceMetric;
  period: StatsPeriod;
}) {
  const router = useRouter();
  const statsQuery = useQuery({
    queryKey: ['progress', 'metric-stats', metric, period],
    queryFn: () => apiClient.getMetricPeriodStats({ metric, period }),
  });
  const stats = statsQuery.data;
  const friendRoute = openFriendChallenge(metric);

  return (
    <ProgressShareFrame
      failed={PROGRESS_COPY.statsFailed}
      isLoading={statsQuery.isPending}
      testID="metric-share"
    >
      {stats ? (
        <SetSharePager
          caption={metricPeriodShareText(stats)}
          content={metricCardContent(stats)}
          onChallenge={friendRoute ? () => router.push(friendRoute) : undefined}
          showChallenge={friendRoute != null}
        />
      ) : null}
    </ProgressShareFrame>
  );
}
