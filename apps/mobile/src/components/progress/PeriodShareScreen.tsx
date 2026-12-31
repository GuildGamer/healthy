import { useQuery } from '@tanstack/react-query';
import { SetSharePager } from '@/components/share';
import { apiClient } from '@/lib/api';
import { PROGRESS_COPY } from './constants/progress-copy';
import type { ReportPeriod } from './period-report-route';
import { periodReportShareText } from './period-totals';
import { recapCardContent } from './progress-cards';
import { ProgressShareFrame } from './ProgressShareFrame';

/** Share a week, a month or a year: the same cards and the same picking as a single set. */
export function PeriodShareScreen({ period, onDay }: { period: ReportPeriod; onDay?: string }) {
  const reportQuery = useQuery({
    queryKey: ['progress', 'period-report', period, onDay ?? 'today'],
    queryFn: () => apiClient.getPeriodReport(onDay ? { period, on: onDay } : { period }),
  });
  const report = reportQuery.data;

  return (
    <ProgressShareFrame
      failed={PROGRESS_COPY.reportFailed}
      isLoading={reportQuery.isPending}
      testID="period-share"
    >
      {report ? (
        <SetSharePager caption={periodReportShareText(report)} content={recapCardContent(report)} />
      ) : null}
    </ProgressShareFrame>
  );
}
