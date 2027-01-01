import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { markAppRevealed, resetAppRevealed } from '@/lib/launch-reveal';
import { CreateAccountScreen } from './CreateAccountScreen';
import { usePendingInvite } from './use-pending-sign-up';
import { useGoogleSignIn } from './use-google-sign-in';

jest.mock('expo-modules-core', () => ({
  ...jest.requireActual<typeof import('expo-modules-core')>('expo-modules-core'),
  requireOptionalNativeModule: jest.fn(),
}));
jest.mock('@/lib/auth-client', () => ({}));
let mockIsFocused = true;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>('@react-navigation/native'),
  useIsFocused: () => mockIsFocused,
}));
jest.mock('./use-pending-sign-up', () => ({ usePendingInvite: jest.fn() }));
jest.mock('./use-google-sign-in', () => ({ useGoogleSignIn: jest.fn() }));
jest.mock('./use-apple-sign-in', () => ({
  useAppleSignIn: () => ({
    start: jest.fn(),
    isAvailable: true,
    isPending: false,
    errorMessage: null,
  }),
}));

type StageProps = { isPresent: boolean; onUnavailable: () => void };
const mockStage = jest.fn((_props: StageProps) => null);
jest.mock('./athlete/AthleteStage', () => ({
  __esModule: true,
  default: (props: StageProps) => mockStage(props),
}));

const google = jest.mocked(useGoogleSignIn);
const invite = jest.mocked(usePendingInvite);
const nativeModule = jest.mocked(requireOptionalNativeModule);

const lastStage = () => mockStage.mock.lastCall?.[0];

function setGoogle(state: { isPending?: boolean; errorMessage?: string | null } = {}) {
  google.mockReturnValue({ start: jest.fn(), isPending: false, errorMessage: null, ...state });
}

const props = { onEmailPress: jest.fn(), onLoginPress: jest.fn(), onSignedIn: jest.fn() };
const originalOs = Platform.OS;

function setPlatformOs(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    get: () => os,
  });
}

async function renderScreen() {
  const view = render(<CreateAccountScreen {...props} />);
  await act(async () => undefined);
  return view;
}

describe('CreateAccountScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetAppRevealed();
    mockIsFocused = true;
    nativeModule.mockReturnValue({});
    setGoogle();
    invite.mockReturnValue({ isPending: false, invite: null } as ReturnType<
      typeof usePendingInvite
    >);
  });

  afterEach(() => {
    setPlatformOs(originalOs);
  });

  it('shows the wordmark, the athlete and the sign-in buttons, with no title', async () => {
    await renderScreen();

    await waitFor(() => expect(mockStage).toHaveBeenCalled());
    expect(screen.getByTestId('beatset-wordmark')).toBeOnTheScreen();
    expect(screen.queryByText('Welcome to Beatset')).toBeNull();
    fireEvent.press(screen.getByTestId('onboarding-login'));
    expect(props.onLoginPress).toHaveBeenCalledTimes(1);
  });

  it('brings him in only once the launch splash opens', async () => {
    await renderScreen();
    await waitFor(() => expect(lastStage()?.isPresent).toBe(false));

    act(() => markAppRevealed());
    expect(lastStage()?.isPresent).toBe(true);
  });

  it('sends him away during a sign-in and brings him back with the reason it failed', async () => {
    markAppRevealed();
    const view = await renderScreen();
    await waitFor(() => expect(lastStage()?.isPresent).toBe(true));

    setGoogle({ isPending: true });
    view.rerender(<CreateAccountScreen {...props} />);
    expect(lastStage()?.isPresent).toBe(false);

    setGoogle({ errorMessage: 'Couldn’t continue with Google.' });
    view.rerender(<CreateAccountScreen {...props} />);
    expect(lastStage()?.isPresent).toBe(true);
    expect(screen.getByText('Couldn’t continue with Google.')).toBeOnTheScreen();
  });

  it('sends him away when another screen opens', async () => {
    markAppRevealed();
    mockIsFocused = false;
    await renderScreen();

    await waitFor(() => expect(lastStage()?.isPresent).toBe(false));
  });

  it('falls back to the cards on a build without the graphics module', async () => {
    nativeModule.mockReturnValue(null);
    await renderScreen();

    expect(screen.getByText('Welcome to Beatset')).toBeOnTheScreen();
    expect(screen.getByTestId('welcome-deck')).toBeOnTheScreen();
    expect(mockStage).not.toHaveBeenCalled();
  });

  it('falls back to the cards when the phone cannot draw him', async () => {
    await renderScreen();
    await waitFor(() => expect(mockStage).toHaveBeenCalled());

    act(() => lastStage()?.onUnavailable());
    expect(screen.getByTestId('welcome-deck')).toBeOnTheScreen();
  });

  it('shows the athlete on Android', async () => {
    setPlatformOs('android');
    await renderScreen();

    await waitFor(() => expect(mockStage).toHaveBeenCalled());
    expect(screen.queryByTestId('welcome-deck')).toBeNull();
  });
});
