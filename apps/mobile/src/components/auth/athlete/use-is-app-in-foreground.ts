import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** False only once the app is off screen; a sign-in sheet over the app does not count. */
export function useIsAppInForeground(): boolean {
  const [isInForeground, setIsInForeground] = useState(AppState.currentState !== 'background');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setIsInForeground(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  return isInForeground;
}
