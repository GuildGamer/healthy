import { matchResultHrefFromUrl } from './match-result-link';

describe('matchResultHrefFromUrl', () => {
  it('maps https settlement links onto the result screen', () => {
    expect(
      matchResultHrefFromUrl('https://beatset.tech/matches/m1abcxyz01/result'),
    ).toBe('/matches/m1abcxyz01/result');
  });

  it('maps the custom-scheme handoff', () => {
    expect(matchResultHrefFromUrl('healthy://matches/m1abcxyz01/result')).toBe(
      '/matches/m1abcxyz01/result',
    );
  });

  it('rejects other hosts and paths', () => {
    expect(
      matchResultHrefFromUrl('https://evil.example/matches/m1abcxyz01/result'),
    ).toBeNull();
    expect(matchResultHrefFromUrl('https://beatset.tech/match/tokenhere')).toBeNull();
  });
});
