/**
 * Preview-only push-up gate lab: flag, defaults, and SecureStore persistence
 * so knobs survive leaving the session without a new native build.
 */
import * as SecureStore from 'expo-secure-store';
import {
  DEFAULT_PUSHUP_GATE_CONFIG,
  normalizePushupGateConfig,
  type PushupGateConfig,
} from './pushup-gate-config';

const STORAGE_KEY = 'pose_gate_lab_config_v1';
const HUD_KEY = 'pose_gate_lab_hud_v1';

/** Preview/EAS env only — ignores `__DEV__` (for tests and release preview). */
export function isPoseGateLabEnvEnabled(): boolean {
  return process.env.EXPO_PUBLIC_POSE_GATE_DEBUG === '1';
}

export function isPoseGateLabEnabled(): boolean {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return true;
  }
  return isPoseGateLabEnvEnabled();
}

export { DEFAULT_PUSHUP_GATE_CONFIG, normalizePushupGateConfig };
export type { PushupGateConfig };

let memoryConfig: PushupGateConfig = { ...DEFAULT_PUSHUP_GATE_CONFIG };
let memoryHud = true;
let loaded = false;

export function getPoseGateLabConfig(): PushupGateConfig {
  return { ...memoryConfig };
}

export function getPoseGateLabHudEnabled(): boolean {
  return memoryHud;
}

export async function loadPoseGateLab(): Promise<{
  config: PushupGateConfig;
  hudEnabled: boolean;
}> {
  if (loaded) {
    return { config: getPoseGateLabConfig(), hudEnabled: memoryHud };
  }

  try {
    const [rawConfig, rawHud] = await Promise.all([
      SecureStore.getItemAsync(STORAGE_KEY),
      SecureStore.getItemAsync(HUD_KEY),
    ]);
    if (rawConfig) {
      memoryConfig = normalizePushupGateConfig(JSON.parse(rawConfig) as Partial<PushupGateConfig>);
    }
    if (rawHud === '0') {
      memoryHud = false;
    } else if (rawHud === '1') {
      memoryHud = true;
    }
  } catch {
    memoryConfig = { ...DEFAULT_PUSHUP_GATE_CONFIG };
    memoryHud = true;
  }

  loaded = true;
  return { config: getPoseGateLabConfig(), hudEnabled: memoryHud };
}

export async function savePoseGateLabConfig(config: PushupGateConfig): Promise<PushupGateConfig> {
  memoryConfig = normalizePushupGateConfig(config);
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(memoryConfig));
  } catch {
    // In-memory still applies for this JS session.
  }
  return getPoseGateLabConfig();
}

export async function savePoseGateLabHudEnabled(enabled: boolean): Promise<void> {
  memoryHud = enabled;
  try {
    await SecureStore.setItemAsync(HUD_KEY, enabled ? '1' : '0');
  } catch {
    // In-memory still applies.
  }
}

export async function resetPoseGateLabConfig(): Promise<PushupGateConfig> {
  return savePoseGateLabConfig({ ...DEFAULT_PUSHUP_GATE_CONFIG });
}
