import {
  PRODUCTION_LINK_HOSTS,
  acceptedLinkHosts,
  canonicalLinkHost,
  linkHostsFromExtra,
} from './link-hosts';

jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {} as Record<string, unknown>,
  },
}));

const constants = require('expo-constants') as {
  expoConfig: { extra: Record<string, unknown> };
};

describe('linkHostsFromExtra', () => {
  it('falls back to production hosts when extra is missing', () => {
    expect(linkHostsFromExtra(undefined)).toEqual([...PRODUCTION_LINK_HOSTS]);
    expect(linkHostsFromExtra({})).toEqual([...PRODUCTION_LINK_HOSTS]);
    expect(linkHostsFromExtra({ linkHosts: [] })).toEqual([...PRODUCTION_LINK_HOSTS]);
  });

  it('uses the staging host when baked into extra', () => {
    expect(linkHostsFromExtra({ linkHosts: ['stage.beatset.tech'] })).toEqual([
      'stage.beatset.tech',
    ]);
  });
});

describe('acceptedLinkHosts', () => {
  afterEach(() => {
    constants.expoConfig.extra = {};
  });

  it('accepts a staging-only host list from the binary', () => {
    constants.expoConfig.extra = { linkHosts: ['stage.beatset.tech'] };
    expect(acceptedLinkHosts().has('stage.beatset.tech')).toBe(true);
    expect(acceptedLinkHosts().has('beatset.tech')).toBe(false);
  });

  it('defaults to production when extra has no linkHosts', () => {
    expect(acceptedLinkHosts().has('beatset.tech')).toBe(true);
    expect(canonicalLinkHost()).toBe('beatset.tech');
  });
});
