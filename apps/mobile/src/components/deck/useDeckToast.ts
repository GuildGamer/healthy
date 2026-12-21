import { useEffect, useState } from 'react';
import { duration } from '@product/brand';

/** A toast that goes away on its own, or as soon as you tap it. */
export function useDeckToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) {
      return undefined;
    }

    const timer = setTimeout(() => setMessage(null), duration.toastHold);
    return () => clearTimeout(timer);
  }, [message]);

  return { message, show: setMessage, hide: () => setMessage(null) };
}
