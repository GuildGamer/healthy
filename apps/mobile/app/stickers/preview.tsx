import { Redirect } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { StickerPreviewScreen } from '@/components/stickers';
import { useSession } from '@/lib/auth-client';

export default function StickerPreviewRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <StickerPreviewScreen />;
}
