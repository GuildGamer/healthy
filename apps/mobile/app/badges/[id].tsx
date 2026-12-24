import { type Href, Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgeDetailScreen } from '@/components/badges/BadgeDetailScreen';
import { useSession } from '@/lib/auth-client';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function BadgeDetailRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const badgeId = firstParam(params.id);

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!badgeId) {
    return <Redirect href={'/badges' as Href} />;
  }

  return <BadgeDetailScreen badgeId={badgeId} />;
}
