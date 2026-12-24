import { Redirect } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgeHiddenScreen } from '@/components/badges/BadgeHiddenScreen';
import { useSession } from '@/lib/auth-client';

export default function BadgeHiddenRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <BadgeHiddenScreen />;
}
