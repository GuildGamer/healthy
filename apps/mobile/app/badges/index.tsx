import { Redirect } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgeBookScreen } from '@/components/badges/BadgeBookScreen';
import { useSession } from '@/lib/auth-client';

export default function BadgeBookRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <BadgeBookScreen />;
}
