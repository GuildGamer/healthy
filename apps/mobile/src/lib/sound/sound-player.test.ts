import { requireOptionalNativeModule } from 'expo-modules-core';
import { playSound, setSoundEnabledCache } from './sound-player';

jest.mock('expo-modules-core', () => {
  const actual = jest.requireActual('expo-modules-core') as object;
  return {
    ...actual,
    requireOptionalNativeModule: jest.fn(),
  };
});

const mockPlay = jest.fn();
const mockSeekTo = jest.fn();
const mockCreateAudioPlayer = jest.fn(() => ({ play: mockPlay, seekTo: mockSeekTo }));
const mockSetAudioModeAsync = jest.fn(async () => undefined);

jest.mock('expo-audio', () => ({
  createAudioPlayer: (...args: unknown[]) => mockCreateAudioPlayer(...args),
  setAudioModeAsync: (...args: unknown[]) => mockSetAudioModeAsync(...args),
}));

jest.mock('./sound-cues', () => ({
  SOUND_CUES: ['click'],
  SOUND_ASSETS: { click: 1 },
}));

const mockedRequire = requireOptionalNativeModule as jest.MockedFunction<
  typeof requireOptionalNativeModule
>;

describe('playSound', () => {
  afterEach(() => {
    jest.clearAllMocks();
    setSoundEnabledCache(true);
  });

  it('stays silent when the native module is missing', async () => {
    mockedRequire.mockReturnValue(null);
    await playSound('click');
    expect(mockCreateAudioPlayer).not.toHaveBeenCalled();
  });

  it('stays silent when the Settings switch is off', async () => {
    mockedRequire.mockReturnValue({});
    setSoundEnabledCache(false);
    await playSound('click');
    expect(mockCreateAudioPlayer).not.toHaveBeenCalled();
  });

  it('plays when sound is on and the module is present', async () => {
    mockedRequire.mockReturnValue({});
    setSoundEnabledCache(true);
    await playSound('click');
    expect(mockSetAudioModeAsync).toHaveBeenCalled();
    expect(mockCreateAudioPlayer).toHaveBeenCalled();
    expect(mockSeekTo).toHaveBeenCalledWith(0);
    expect(mockPlay).toHaveBeenCalled();
  });
});
