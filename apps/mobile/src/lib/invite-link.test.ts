import { inviteHrefFromUrl } from './invite-link';

jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {} as Record<string, unknown>,
  },
}));

const constants = require('expo-constants') as {
  expoConfig: { extra: Record<string, unknown> };
};

const TOKEN = 'abc_token-1';

describe('inviteHrefFromUrl', () => {
  afterEach(() => {
    constants.expoConfig.extra = {};
  });

  it('maps the shared https invite to the join route', () => {
    expect(inviteHrefFromUrl(`https://beatset.tech/match/${TOKEN}`)).toBe(`/match/${TOKEN}`);
  });

  it('keeps invites already sent on the previous site', () => {
    expect(inviteHrefFromUrl(`https://www.gethealthyapp.com/match/${TOKEN}`)).toBe(
      `/match/${TOKEN}`,
    );
    expect(inviteHrefFromUrl(`https://gethealthyapp.com/match/${TOKEN}`)).toBe(`/match/${TOKEN}`);
  });

  it('maps a staging invite when the binary claims that host', () => {
    constants.expoConfig.extra = { linkHosts: ['stage.beatset.tech'] };
    expect(inviteHrefFromUrl(`https://stage.beatset.tech/match/${TOKEN}`)).toBe(
      `/match/${TOKEN}`,
    );
    expect(inviteHrefFromUrl(`https://beatset.tech/match/${TOKEN}`)).toBeNull();
  });

  it('tolerates a trailing slash', () => {
    expect(inviteHrefFromUrl(`https://beatset.tech/match/${TOKEN}/`)).toBe(`/match/${TOKEN}`);
  });

  it('maps the custom scheme as the webview fallback', () => {
    expect(inviteHrefFromUrl(`healthy://match/${TOKEN}`)).toBe(`/match/${TOKEN}`);
  });

  it('ignores the rest of the site, other hosts, and the match board', () => {
    expect(inviteHrefFromUrl('https://beatset.tech/privacy')).toBeNull();
    expect(inviteHrefFromUrl('https://beatset.tech/')).toBeNull();
    expect(inviteHrefFromUrl(`https://example.com/match/${TOKEN}`)).toBeNull();
    expect(inviteHrefFromUrl(`https://beatset.tech/matches/${TOKEN}`)).toBeNull();
    expect(inviteHrefFromUrl('healthy://matches/abc_token-1')).toBeNull();
    expect(inviteHrefFromUrl('not a url')).toBeNull();
  });
});
