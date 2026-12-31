import type { MatchMetric } from '@product/contract';
import { useNavigation, useRouter } from 'expo-router';
import { useRef } from 'react';
import { startSetHref, TODAY_HREF } from './start-set-href';

/**
 * Leave the badge sheet, then open Today, a challenge, or a contest.
 *
 * The badge page is a form sheet. Pushing a screen without its own
 * presentation stacks it inside that sheet, so Today arrives trapped.
 * Today is already under the sheet: pop back to it. A challenge or contest
 * replaces the sheet, so Back returns to the badge book.
 */
export function useStartSet(metric: MatchMetric | null): () => Promise<void> {
  const router = useRouter();
  const navigation = useNavigation();
  const starting = useRef(false);

  return async function startSet() {
    if (starting.current) {
      return;
    }

    starting.current = true;
    const href = await startSetHref(metric);

    // The sheet may have been closed, or a first tap may have already left it.
    if (!navigation.isFocused()) {
      return;
    }

    if (href === TODAY_HREF) {
      router.dismissTo(TODAY_HREF);
      return;
    }

    router.replace(href);
  };
}
