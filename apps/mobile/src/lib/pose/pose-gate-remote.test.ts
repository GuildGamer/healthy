import type { PoseGateByMetric } from '@product/contract';
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_PUSHUP_GATE_CONFIG } from './pushup-gate-config';
import {
  POSE_GATE_STORAGE_KEY,
  readPoseGateLastGood,
  resolvePushupGateConfig,
  writePoseGateLastGood,
} from './pose-gate-remote';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const getItemAsync = jest.mocked(SecureStore.getItemAsync);
const setItemAsync = jest.mocked(SecureStore.setItemAsync);
const deleteItemAsync = jest.mocked(SecureStore.deleteItemAsync);

describe('resolvePushupGateConfig', () => {
  it('uses baked defaults when remote is missing', () => {
    expect(resolvePushupGateConfig(undefined)).toEqual(DEFAULT_PUSHUP_GATE_CONFIG);
    expect(resolvePushupGateConfig({})).toEqual(DEFAULT_PUSHUP_GATE_CONFIG);
  });

  it('normalizes remote pushups', () => {
    const remote: PoseGateByMetric = {
      pushups: {
        returnFraction: 0.95,
        returnConfirmFrames: 4,
        minRepIntervalMs: 200,
        enterThreshold: 0.8,
        exitThreshold: 0.2,
      },
    };
    expect(resolvePushupGateConfig(remote)).toEqual(remote.pushups);
  });
});

describe('pose gate SecureStore last-good', () => {
  beforeEach(() => {
    getItemAsync.mockReset();
    setItemAsync.mockReset();
    deleteItemAsync.mockReset();
  });

  it('writes and reads a valid blob', async () => {
    const poseGate: PoseGateByMetric = {
      pushups: { ...DEFAULT_PUSHUP_GATE_CONFIG },
    };
    setItemAsync.mockResolvedValue();
    getItemAsync.mockResolvedValue(JSON.stringify(poseGate));

    await writePoseGateLastGood(poseGate);
    expect(setItemAsync).toHaveBeenCalledWith(
      POSE_GATE_STORAGE_KEY,
      JSON.stringify(poseGate),
    );

    await expect(readPoseGateLastGood()).resolves.toEqual(poseGate);
  });

  it('drops poison cache', async () => {
    getItemAsync.mockResolvedValue(JSON.stringify({ pushups: { returnFraction: 'nope' } }));
    deleteItemAsync.mockResolvedValue();

    await expect(readPoseGateLastGood()).resolves.toBeNull();
    expect(deleteItemAsync).toHaveBeenCalledWith(POSE_GATE_STORAGE_KEY);
  });
});
