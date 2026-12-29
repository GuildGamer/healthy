import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  requestPasswordResetEmail,
  resetPasswordWithOtp,
  signIn,
  waitForSession,
} from '@/lib/auth-client';
import { ResetPasswordScreen } from './ResetPasswordScreen';

jest.mock('@/lib/auth-client', () => ({
  requestPasswordResetEmail: jest.fn(),
  resetPasswordWithOtp: jest.fn(),
  signIn: { email: jest.fn() },
  waitForSession: jest.fn(),
}));

jest.mock('@/lib/last-sign-in-method', () => ({
  saveLastSignInMethod: jest.fn(async () => undefined),
}));

const mockedReset = jest.mocked(resetPasswordWithOtp);
const mockedSignIn = signIn.email as unknown as jest.Mock;
const mockedWaitForSession = jest.mocked(waitForSession);

function fillAndSave() {
  fireEvent.changeText(screen.getByTestId('reset-password-otp'), '123456');
  fireEvent.changeText(screen.getByTestId('reset-password-new'), 'morningwalk9');
  fireEvent.press(screen.getByTestId('reset-password-submit'));
}

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(requestPasswordResetEmail).mockResolvedValue({ error: null });
    mockedReset.mockResolvedValue({ error: null });
    mockedSignIn.mockResolvedValue({ error: null });
    mockedWaitForSession.mockResolvedValue(true);
  });

  it('sends the person to log in when the password saved but sign-in did not finish', async () => {
    mockedSignIn.mockResolvedValue({ error: { message: 'nope', status: 500 } });
    const onPasswordSaved = jest.fn();

    render(
      <ResetPasswordScreen
        email="ada@example.com"
        onBackPress={jest.fn()}
        onPasswordSaved={onPasswordSaved}
        onSignedIn={jest.fn()}
      />,
    );

    fillAndSave();

    await waitFor(() => {
      expect(onPasswordSaved).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByLabelText('Couldn’t reach Beatset. Check your connection and try again.')).toBeNull();
  });

  it('still shows a connection error when the reset itself cannot reach the server', async () => {
    mockedReset.mockRejectedValue(new Error('offline'));

    render(
      <ResetPasswordScreen
        email="ada@example.com"
        onBackPress={jest.fn()}
        onPasswordSaved={jest.fn()}
        onSignedIn={jest.fn()}
      />,
    );

    fillAndSave();

    await waitFor(() => {
      expect(
        screen.getByLabelText('Couldn’t reach Beatset. Check your connection and try again.'),
      ).toBeTruthy();
    });
  });
});
