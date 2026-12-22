import { isPoseMetric } from '@product/contract/match-board';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { StickerShareScreen } from '@/components/stickers/StickerShareScreen';
import type { StickerLevel } from '@/components/stickers';
import { useSession } from '@/lib/auth-client';

export default function StickerShareRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{
    stickerId?: string;
    level?: string;
    contestMetric?: string;
  }>();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!params.stickerId) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <StickerShareScreen
      contestMetric={parseContestMetric(params.contestMetric)}
      level={parseLevel(params.level)}
      stickerId={params.stickerId}
    />
  );
}

function parseLevel(value: string | undefined): StickerLevel {
  if (value === '1' || value === '2' || value === '3') {
    return Number(value) as StickerLevel;
  }

  return 0;
}

function parseContestMetric(value: string | undefined) {
  if (value === 'walk' || (value && isPoseMetric(value))) {
    return value;
  }

  return undefined;
}
