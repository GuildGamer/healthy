import type { BadgeShape } from '@product/contract';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { BadgeHiddenScreen } from '@/components/badges/BadgeHiddenScreen';
import { useSession } from '@/lib/auth-client';

const SHAPES: readonly BadgeShape[] = ['scallop', 'blob', 'shield', 'round'];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function BadgeHiddenRoute() {
  const { data: session, isPending } = useSession();
  const params = useLocalSearchParams<{ shape?: string | string[] }>();
  const shape = parseShape(firstParam(params.shape));

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return <BadgeHiddenScreen shape={shape} />;
}

function parseShape(value: string | undefined): BadgeShape {
  if (value && SHAPES.includes(value as BadgeShape)) {
    return value as BadgeShape;
  }

  return 'blob';
}
