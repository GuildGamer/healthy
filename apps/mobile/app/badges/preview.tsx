import { Redirect } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgePreviewScreen } from '@/components/badges';
import { useSession } from '@/lib/auth-client';

export default function BadgePreviewRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <BadgePreviewScreen />;
}
