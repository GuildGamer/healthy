import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

function subscribe(listener: () => void): () => void {
  const subscription = AppState.addEventListener('change', listener);
  return () => subscription.remove();
}

const getSnapshot = () => AppState.currentState === 'active';

/**
 * False in the background, and under a system sheet such as Apple's sign-in:
 * iOS holds back all GL work until the app is active again, so anything that
 * waits for a frame would wait as long as the sheet is up.
 */
export function useIsAppActive(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
