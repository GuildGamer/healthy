import type { StickerShape } from '@product/contract';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { StickerHiddenScreen } from '@/components/stickers/StickerHiddenScreen';
import { useSession } from '@/lib/auth-client';

const SHAPES: readonly StickerShape[] = ['scallop', 'blob', 'shield', 'round'];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function StickerHiddenRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{ shape?: string | string[] }>();
  const shape = parseShape(firstParam(params.shape));

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <StickerHiddenScreen shape={shape} />;
}

function parseShape(value: string | undefined): StickerShape {
  if (value && SHAPES.includes(value as StickerShape)) {
    return value as StickerShape;
  }

  return 'blob';
}
