import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'sound_enabled';

/** Sound is on until the person turns it off. */
export const DEFAULT_SOUND_ENABLED = true;

export async function loadSoundEnabled(): Promise<boolean> {
  try {
    const stored = await SecureStore.getItemAsync(STORAGE_KEY);
    if (stored === '0') {
      return false;
    }
    if (stored === '1') {
      return true;
    }
  } catch {
    // Unreadable storage falls back to the default rather than blocking launch.
  }

  return DEFAULT_SOUND_ENABLED;
}

export async function saveSoundEnabled(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, enabled ? '1' : '0');
}
