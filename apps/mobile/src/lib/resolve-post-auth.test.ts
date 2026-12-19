import { apiClient } from './api';
import {
  resetPostAuthResolveForTests,
  resolvePostAuthHref,
} from './resolve-post-auth';

jest.mock('./api', () => ({
  apiClient: {
    me: jest.fn(),
    updateCategories: jest.fn(),
  },
}));

jest.mock('./auth-client', () => ({
  waitForSession: jest.fn(),
  getSessionData: jest.fn(),
  isEmailVerified: jest.fn(() => true),
}));

jest.mock('./deferred-invite', () => ({
  claimDeferredInviteToken: jest.fn(async () => undefined),
  isMatchInviteToken: jest.fn(() => false),
}));

jest.mock('./pending-match-token', () => ({
  peekPendingMatchToken: jest.fn(async () => null),
  takePendingMatchToken: jest.fn(async () => null),
}));

jest.mock('./reminders-intro', () => ({
  hasAnsweredRemindersIntro: jest.fn(async () => true),
}));

const { waitForSession, getSessionData } = jest.requireMock('./auth-client') as {
  waitForSession: jest.Mock;
  getSessionData: jest.Mock;
};

const mockedApi = apiClient as unknown as {
  me: jest.Mock;
  updateCategories: jest.Mock;
};

const completeMe = {
  name: 'Ada',
  categories: ['general'],
  countryCode: 'NG',
  reminderEnabled: true,
};

describe('resolvePostAuthHref', () => {
  beforeEach(() => {
    resetPostAuthResolveForTests();
    mockedApi.me.mockReset();
    mockedApi.updateCategories.mockReset();
    waitForSession.mockReset();
    getSessionData.mockReset();
    waitForSession.mockResolvedValue(true);
    getSessionData.mockResolvedValue({ user: { name: 'Ada' } });
    mockedApi.me.mockResolvedValue(completeMe);
  });

  it('shares one /me call across concurrent resolvers', async () => {
    let releaseMe: (value: typeof completeMe) => void = () => undefined;
    mockedApi.me.mockReturnValue(
      new Promise((resolve) => {
        releaseMe = resolve;
      }),
    );

    const first = resolvePostAuthHref();
    const second = resolvePostAuthHref();
    releaseMe(completeMe);

    await expect(Promise.all([first, second])).resolves.toEqual(['/(tabs)', '/(tabs)']);
    expect(mockedApi.me).toHaveBeenCalledTimes(1);
    expect(mockedApi.updateCategories).not.toHaveBeenCalled();
  });

  it('returns null when there is no session', async () => {
    waitForSession.mockResolvedValue(false);

    await expect(resolvePostAuthHref()).resolves.toBeNull();
    expect(mockedApi.me).not.toHaveBeenCalled();
  });
});
