import { type Href, Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { StickerDetailScreen } from '@/components/stickers/StickerDetailScreen';
import { useSession } from '@/lib/auth-client';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function StickerDetailRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const stickerId = firstParam(params.id);

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!stickerId) {
    return <Redirect href={'/stickers' as Href} />;
  }

  return <StickerDetailScreen stickerId={stickerId} />;
}
