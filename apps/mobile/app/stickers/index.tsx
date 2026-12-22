import { Redirect } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { StickerBookScreen } from '@/components/stickers/StickerBookScreen';
import { useSession } from '@/lib/auth-client';

export default function StickerBookRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <StickerBookScreen />;
}
