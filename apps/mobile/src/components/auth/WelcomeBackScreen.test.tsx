import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { markAppRevealed, resetAppRevealed } from '@/lib/launch-reveal';
import { WelcomeBackScreen } from './WelcomeBackScreen';

jest.mock('expo-modules-core', () => ({
  ...jest.requireActual<typeof import('expo-modules-core')>('expo-modules-core'),
  requireOptionalNativeModule: jest.fn(),
}));
jest.mock('@/lib/auth-client', () => ({}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>('@react-navigation/native'),
  useIsFocused: () => true,
}));

const mockSocial = { start: jest.fn(), isAvailable: true, isPending: false, errorMessage: null };
jest.mock('./use-google-sign-in', () => ({ useGoogleSignIn: () => mockSocial }));
jest.mock('./use-apple-sign-in', () => ({ useAppleSignIn: () => mockSocial }));
jest.mock('./use-last-sign-in-method', () => ({ useLastSignInMethod: () => 'google' }));

const mockStage = jest.fn((_props: { isPresent: boolean }) => null);
jest.mock('./athlete/AthleteStage', () => ({
  __esModule: true,
  default: (props: { isPresent: boolean }) => mockStage(props),
}));

const nativeModule = jest.mocked(requireOptionalNativeModule);
const props = {
  onBackPress: jest.fn(),
  onEmailPress: jest.fn(),
  onNewHerePress: jest.fn(),
  onSignedIn: jest.fn(),
};

async function renderScreen() {
  render(<WelcomeBackScreen {...props} />);
  await act(async () => undefined);
}

describe('WelcomeBackScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetAppRevealed();
    nativeModule.mockReturnValue({});
  });

  it('shows the athlete, as the first screen does, with a way back', async () => {
    markAppRevealed();
    await renderScreen();

    await waitFor(() => expect(mockStage.mock.lastCall?.[0].isPresent).toBe(true));
    expect(screen.queryByTestId('welcome-deck')).toBeNull();
    fireEvent.press(screen.getByTestId('auth-back'));
    expect(props.onBackPress).toHaveBeenCalledTimes(1);
  });

  it('keeps the title and cards on a build without the graphics module', async () => {
    nativeModule.mockReturnValue(null);
    await renderScreen();

    expect(screen.getByText('Welcome back')).toBeOnTheScreen();
    expect(screen.getByTestId('welcome-deck')).toBeOnTheScreen();
  });
});
