import { renderHook, act } from '@testing-library/react-native';
import { signInWithGoogle, waitForSession } from '@/lib/auth-client';
import { CONNECTION_FAILED_MESSAGE } from './constants/auth-messages';
import { useGoogleSignIn } from './use-google-sign-in';

jest.mock('@/lib/auth-client', () => ({
  signInWithGoogle: jest.fn(),
  waitForSession: jest.fn(),
}));

jest.mock('@/lib/last-sign-in-method', () => ({
  saveLastSignInMethod: jest.fn(async () => undefined),
}));

const mockedSignIn = jest.mocked(signInWithGoogle);
const mockedWaitForSession = jest.mocked(waitForSession);

describe('useGoogleSignIn', () => {
  beforeEach(() => {
    mockedSignIn.mockReset();
    mockedWaitForSession.mockReset();
  });

  it('does not show a connection error when a session already exists', async () => {
    mockedSignIn.mockRejectedValue(new Error('network'));
    mockedWaitForSession.mockResolvedValue(true);
    const onSignedIn = jest.fn(async () => undefined);

    const { result } = renderHook(() => useGoogleSignIn(onSignedIn));

    await act(async () => {
      await result.current.start();
    });

    expect(onSignedIn).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBeNull();
  });

  it('does not call a later screen failure a Google failure', async () => {
    mockedSignIn.mockResolvedValue({ error: null });
    mockedWaitForSession.mockResolvedValue(true);
    const onSignedIn = jest.fn(async () => {
      throw new Error('profile');
    });

    const { result } = renderHook(() => useGoogleSignIn(onSignedIn));

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.errorMessage).toBeNull();
  });

  it('shows the connection error when sign-in fails and no session exists', async () => {
    mockedSignIn.mockRejectedValue(new Error('network'));
    mockedWaitForSession.mockResolvedValue(false);

    const { result } = renderHook(() => useGoogleSignIn(jest.fn()));

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.errorMessage).toBe(CONNECTION_FAILED_MESSAGE);
  });
});
