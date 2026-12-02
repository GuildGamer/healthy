import { Alert, Platform } from 'react-native';
import type { LocationModule } from '@/lib/device-health';
import { requestWalkBackgroundLocationIfAllowed } from './walk-background-location-disclosure';

function locationModule(overrides: Partial<LocationModule> = {}): LocationModule {
  return {
    PermissionStatus: { GRANTED: 'granted' },
    Accuracy: { Balanced: 3, High: 4 },
    requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    getBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'undetermined' })),
    requestBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    watchPositionAsync: jest.fn(),
    ...overrides,
  };
}

describe('requestWalkBackgroundLocationIfAllowed', () => {
  const originalOs = Platform.OS;
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    alertSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
  });

  it('skips Always on Android', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    const location = locationModule();
    await expect(requestWalkBackgroundLocationIfAllowed(location)).resolves.toBe(false);
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns true when Always is already granted', async () => {
    const location = locationModule({
      getBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
    });
    await expect(requestWalkBackgroundLocationIfAllowed(location)).resolves.toBe(true);
    expect(alertSpy).not.toHaveBeenCalled();
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('explains then requests when the walker continues', async () => {
    alertSpy.mockImplementation((_title, _message, buttons) => {
      const continueButton = (
        buttons as { text?: string; onPress?: () => void }[] | undefined
      )?.find((button) => button.text === 'Continue');
      continueButton?.onPress?.();
    });
    const location = locationModule();
    await expect(requestWalkBackgroundLocationIfAllowed(location)).resolves.toBe(true);
    expect(alertSpy).toHaveBeenCalled();
    expect(location.requestBackgroundPermissionsAsync).toHaveBeenCalled();
  });

  it('skips the system dialog when the walker chooses While Using only', async () => {
    alertSpy.mockImplementation((_title, _message, buttons) => {
      const skip = (buttons as { text?: string; onPress?: () => void }[] | undefined)?.find(
        (button) => button.text === 'While Using only',
      );
      skip?.onPress?.();
    });
    const location = locationModule();
    await expect(requestWalkBackgroundLocationIfAllowed(location)).resolves.toBe(false);
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });
});
