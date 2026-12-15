import * as SecureStore from 'expo-secure-store';
import {
  DEFAULT_SOUND_ENABLED,
  loadSoundEnabled,
  saveSoundEnabled,
} from './sound-preference';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

const mockedGet = SecureStore.getItemAsync as jest.MockedFunction<typeof SecureStore.getItemAsync>;
const mockedSet = SecureStore.setItemAsync as jest.MockedFunction<typeof SecureStore.setItemAsync>;

describe('sound-preference', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('defaults to on when nothing is stored', async () => {
    mockedGet.mockResolvedValue(null);
    await expect(loadSoundEnabled()).resolves.toBe(DEFAULT_SOUND_ENABLED);
  });

  it('reads off when the stored value is 0', async () => {
    mockedGet.mockResolvedValue('0');
    await expect(loadSoundEnabled()).resolves.toBe(false);
  });

  it('writes 1 and 0', async () => {
    await saveSoundEnabled(true);
    expect(mockedSet).toHaveBeenCalledWith('sound_enabled', '1');
    await saveSoundEnabled(false);
    expect(mockedSet).toHaveBeenCalledWith('sound_enabled', '0');
  });
});
