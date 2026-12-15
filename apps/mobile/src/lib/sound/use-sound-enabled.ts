import { useCallback, useEffect, useState } from 'react';

import {
  DEFAULT_SOUND_ENABLED,
  loadSoundEnabled,
  saveSoundEnabled,
} from './sound-preference';
import { setSoundEnabledCache } from './sound-player';

/** The Settings "Sounds" switch, kept current while the screen is open. */
export function useSoundEnabled(): {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  isReady: boolean;
} {
  const [enabled, setEnabledState] = useState(DEFAULT_SOUND_ENABLED);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isActive = true;
    void loadSoundEnabled().then((value) => {
      if (!isActive) {
        return;
      }
      setEnabledState(value);
      setSoundEnabledCache(value);
      setIsReady(true);
    });
    return () => {
      isActive = false;
    };
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    setSoundEnabledCache(next);
    void saveSoundEnabled(next);
  }, []);

  return { enabled, setEnabled, isReady };
}
