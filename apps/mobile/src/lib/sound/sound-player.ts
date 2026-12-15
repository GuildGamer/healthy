import { requireOptionalNativeModule } from 'expo-modules-core';

import { type SoundCue, SOUND_ASSETS, SOUND_CUES } from './sound-cues';
import { loadSoundEnabled } from './sound-preference';

type AudioModule = typeof import('expo-audio');
type AudioPlayer = ReturnType<AudioModule['createAudioPlayer']>;

let audioModule: AudioModule | null | undefined;
let players: Partial<Record<SoundCue, AudioPlayer>> | null = null;
let modeReady: Promise<void> | null = null;
let enabledCache: boolean | null = null;

function isAudioNativeAvailable(): boolean {
  return requireOptionalNativeModule('ExpoAudio') != null;
}

function loadAudioModule(): AudioModule | null {
  if (audioModule !== undefined) {
    return audioModule;
  }

  try {
    // Deferred require keeps this file import-safe when ExpoAudio is absent.
    // Prefer require so Jest mocks apply (dynamic import does not).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    audioModule = require('expo-audio') as AudioModule;
    return audioModule;
  } catch {
    audioModule = null;
    return null;
  }
}

async function ensureMode(audio: AudioModule): Promise<void> {
  if (!modeReady) {
    modeReady = audio
      .setAudioModeAsync({
        // Respect the silent switch / ringer.
        playsInSilentMode: false,
        allowsRecording: false,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      })
      .catch(() => {
        // A flourish must never fail the act it is celebrating.
      });
  }

  await modeReady;
}

function ensurePlayers(audio: AudioModule): Partial<Record<SoundCue, AudioPlayer>> {
  if (players) {
    return players;
  }

  const next: Partial<Record<SoundCue, AudioPlayer>> = {};
  for (const cue of SOUND_CUES) {
    try {
      next[cue] = audio.createAudioPlayer(SOUND_ASSETS[cue]);
    } catch {
      // Missing asset or player failure leaves that cue silent.
    }
  }
  players = next;
  return players;
}

/** Lets Settings flip the switch without waiting for the next SecureStore read. */
export function setSoundEnabledCache(enabled: boolean): void {
  enabledCache = enabled;
}

export async function refreshSoundEnabledCache(): Promise<boolean> {
  enabledCache = await loadSoundEnabled();
  return enabledCache;
}

/**
 * Plays a short cue. Stays silent when the native module is missing, the
 * Settings switch is off, or the player fails.
 */
export async function playSound(cue: SoundCue): Promise<void> {
  if (!isAudioNativeAvailable()) {
    return;
  }

  const audio = loadAudioModule();
  if (!audio) {
    return;
  }

  if (enabledCache === null) {
    enabledCache = await loadSoundEnabled();
  }
  if (!enabledCache) {
    return;
  }

  try {
    await ensureMode(audio);
    const player = ensurePlayers(audio)[cue];
    if (!player) {
      return;
    }

    player.seekTo(0);
    player.play();
  } catch {
    // Silenced audio, Low Power Mode, and unsupported hardware all land here.
  }
}
