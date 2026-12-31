import { describe, expect, it } from 'vitest';
import { recapHighlightLine } from './recap-highlight-line.js';

describe('recapHighlightLine', () => {
  it('shortens big counts and keeps one of anything singular', () => {
    expect(recapHighlightLine({ metric: 'pushups', count: 1240, unit: 'push-ups' })).toBe(
      '1.2k push-ups',
    );
    expect(recapHighlightLine({ metric: 'walk', count: 1, unit: 'minutes' })).toBe('1 minute');
  });

  it('shows a plank as time, then as minutes past an hour', () => {
    expect(recapHighlightLine({ metric: 'plank', count: 620, unit: 'seconds' })).toBe(
      '10:20 plank',
    );
    expect(recapHighlightLine({ metric: 'plank', count: 5900, unit: 'seconds' })).toBe(
      '98 plank minutes',
    );
  });

  it('has nothing to say when nothing was measured', () => {
    expect(recapHighlightLine(null)).toBeNull();
  });
});
