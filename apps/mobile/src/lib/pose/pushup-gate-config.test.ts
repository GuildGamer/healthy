import {
  DEFAULT_PUSHUP_GATE_CONFIG,
  normalizePushupGateConfig,
} from './pushup-gate-config';

describe('normalizePushupGateConfig', () => {
  it('returns defaults for nullish input', () => {
    expect(normalizePushupGateConfig(null)).toEqual(DEFAULT_PUSHUP_GATE_CONFIG);
    expect(normalizePushupGateConfig(undefined)).toEqual(DEFAULT_PUSHUP_GATE_CONFIG);
  });

  it('clamps and fills partial overrides', () => {
    expect(
      normalizePushupGateConfig({
        returnFraction: 0.9,
        returnConfirmFrames: 3.7,
        minRepIntervalMs: -10,
      }),
    ).toEqual({
      ...DEFAULT_PUSHUP_GATE_CONFIG,
      returnFraction: 0.9,
      returnConfirmFrames: 4,
      minRepIntervalMs: 0,
    });
  });

  it('keeps exit below enter', () => {
    const next = normalizePushupGateConfig({
      enterThreshold: 0.6,
      exitThreshold: 0.7,
    });
    expect(next.enterThreshold).toBe(0.6);
    expect(next.exitThreshold).toBeLessThan(next.enterThreshold);
  });
});
