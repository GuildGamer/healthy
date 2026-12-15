import { buildUpLevel } from './build-up-level';

describe('buildUpLevel', () => {
  it('stays a tick under half', () => {
    expect(buildUpLevel(0)).toBe('tick');
    expect(buildUpLevel(0.49)).toBe('tick');
  });

  it('steps up through light and medium', () => {
    expect(buildUpLevel(0.5)).toBe('light');
    expect(buildUpLevel(0.79)).toBe('light');
    expect(buildUpLevel(0.8)).toBe('medium');
    expect(buildUpLevel(0.99)).toBe('medium');
  });

  it('hits heavy at full', () => {
    expect(buildUpLevel(1)).toBe('heavy');
    expect(buildUpLevel(1.2)).toBe('heavy');
  });
});
