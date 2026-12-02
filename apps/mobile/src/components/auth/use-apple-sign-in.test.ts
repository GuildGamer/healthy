import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import { renderHook, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { useAppleSignIn } from './use-apple-sign-in';

jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {} as Record<string, unknown>,
  },
}));

function setPlatformOs(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    get: () => os,
  });
}

function setAppleSignInEnabled(value: unknown) {
  const constants = Constants as { expoConfig: { extra: Record<string, unknown> } };
  if (value === undefined) {
    delete constants.expoConfig.extra.appleSignInEnabled;
    return;
  }
  constants.expoConfig.extra.appleSignInEnabled = value;
}

describe('useAppleSignIn', () => {
  const isAvailableAsync = AppleAuthentication.isAvailableAsync as jest.Mock;

  beforeEach(() => {
    setPlatformOs('ios');
    setAppleSignInEnabled(undefined);
    isAvailableAsync.mockReset();
    isAvailableAsync.mockResolvedValue(true);
  });

  it('does not offer Apple when the staging binary omitted the entitlement', async () => {
    setAppleSignInEnabled(false);

    const { result } = renderHook(() => useAppleSignIn(jest.fn()));
    await Promise.resolve();

    expect(result.current.isAvailable).toBe(false);
    expect(isAvailableAsync).not.toHaveBeenCalled();
  });

  it('asks the device when the build includes Sign in with Apple', async () => {
    setAppleSignInEnabled(true);

    const { result } = renderHook(() => useAppleSignIn(jest.fn()));

    await waitFor(() => {
      expect(result.current.isAvailable).toBe(true);
    });
    expect(isAvailableAsync).toHaveBeenCalledTimes(1);
  });
});
