import { compactCount, compactValue } from './compact-count';

describe('compactCount', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1000, '1k'],
    [1204, '1.2k'],
    [5940, '5.9k'],
    [5999, '5.9k'],
    [12_050, '12k'],
    [99_990, '99.9k'],
    [128_400, '128k'],
    [999_999, '999k'],
    [1_250_000, '1.2M'],
  ])('%i reads as %s, never rounded up', (count, text) => {
    expect(compactCount(count)).toBe(text);
  });

  it('leaves anything that is not a whole number alone', () => {
    expect(compactValue('5940')).toBe('5.9k');
    expect(compactValue('5,940')).toBe('5.9k');
    expect(compactValue('1:20')).toBe('1:20');
    expect(compactValue('Done')).toBe('Done');
  });
});
