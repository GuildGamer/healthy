import { isPoseGateLabEnvEnabled } from './pose-gate-lab';

describe('isPoseGateLabEnvEnabled', () => {
  const previous = process.env.EXPO_PUBLIC_POSE_GATE_DEBUG;

  afterEach(() => {
    if (previous === undefined) {
      delete process.env.EXPO_PUBLIC_POSE_GATE_DEBUG;
    } else {
      process.env.EXPO_PUBLIC_POSE_GATE_DEBUG = previous;
    }
  });

  it('is true only when EXPO_PUBLIC_POSE_GATE_DEBUG is 1', () => {
    process.env.EXPO_PUBLIC_POSE_GATE_DEBUG = '1';
    expect(isPoseGateLabEnvEnabled()).toBe(true);

    process.env.EXPO_PUBLIC_POSE_GATE_DEBUG = '0';
    expect(isPoseGateLabEnvEnabled()).toBe(false);

    delete process.env.EXPO_PUBLIC_POSE_GATE_DEBUG;
    expect(isPoseGateLabEnvEnabled()).toBe(false);
  });
});
