import { describe, expect, it } from 'vitest';
import { matchResultOpenUrl } from './match-result-open-url.js';

describe('matchResultOpenUrl', () => {
  it('builds a site path the app claims', () => {
    expect(matchResultOpenUrl('https://beatset.tech/', 'm1abcxyz')).toBe(
      'https://beatset.tech/matches/m1abcxyz/result',
    );
  });
});
