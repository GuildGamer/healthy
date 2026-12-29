import { useSyncExternalStore } from 'react';

let isRevealed = false;
const listeners = new Set<() => void>();

/** Called as the launch splash opens onto the app. */
export function markAppRevealed(): void {
  if (isRevealed) {
    return;
  }
  isRevealed = true;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => isRevealed;

/**
 * False while the launch splash still covers the app, so a screen's entrance
 * can wait until someone is there to see it.
 */
export function useIsAppRevealed(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Test helper. */
export function resetAppRevealed(): void {
  isRevealed = false;
}
