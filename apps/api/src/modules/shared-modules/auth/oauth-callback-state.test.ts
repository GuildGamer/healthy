import { describe, expect, it, vi } from 'vitest';
import {
  beginOAuthCallbackHold,
  consumeReleasedOAuthState,
  currentOAuthCallbackHold,
  isOAuthCallbackPath,
  MOBILE_OAUTH_ERROR_URL,
  readQueryState,
  releaseOAuthCallbackHold,
  shouldHoldOAuthStateDelete,
} from './oauth-callback-state.js';

describe('isOAuthCallbackPath', () => {
  it('matches the Google callback path', () => {
    expect(isOAuthCallbackPath('/callback/google')).toBe(true);
  });

  it('ignores other auth paths', () => {
    expect(isOAuthCallbackPath('/sign-in/social')).toBe(false);
    expect(isOAuthCallbackPath(undefined)).toBe(false);
  });
});

describe('readQueryState', () => {
  it('reads a non-empty state string', () => {
    expect(readQueryState({ state: 'abc' })).toBe('abc');
  });

  it('rejects missing or empty state', () => {
    expect(readQueryState({})).toBeNull();
    expect(readQueryState({ state: '' })).toBeNull();
    expect(readQueryState(null)).toBeNull();
  });
});

describe('shouldHoldOAuthStateDelete', () => {
  it('holds the matching identifier until release', () => {
    const hold = { identifier: 'state-1', released: false };
    expect(shouldHoldOAuthStateDelete('state-1', hold)).toBe(true);
    expect(shouldHoldOAuthStateDelete('other', hold)).toBe(false);
    expect(shouldHoldOAuthStateDelete('state-1', { ...hold, released: true })).toBe(
      false,
    );
  });
});

describe('OAuth callback hold', () => {
  it('keeps the verification until the hold is released', async () => {
    beginOAuthCallbackHold('state-1');
    expect(shouldHoldOAuthStateDelete('state-1', currentOAuthCallbackHold())).toBe(
      true,
    );

    const deleted: string[] = [];
    await consumeReleasedOAuthState(async (identifier) => {
      deleted.push(identifier);
    });

    expect(deleted).toEqual(['state-1']);
    expect(releaseOAuthCallbackHold()).toBeNull();
    expect(shouldHoldOAuthStateDelete('state-1', currentOAuthCallbackHold())).toBe(
      false,
    );
  });

  it('logs a delete failure instead of throwing', async () => {
    beginOAuthCallbackHold('state-2');
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await consumeReleasedOAuthState(async () => {
      throw new Error('db down');
    });

    expect(error).toHaveBeenCalledWith('[oauth-callback-state] db down');
    error.mockRestore();
  });
});

describe('MOBILE_OAUTH_ERROR_URL', () => {
  it('returns the Expo auth session to the app scheme', () => {
    expect(MOBILE_OAUTH_ERROR_URL).toBe('healthy:///');
  });
});
