import * as Location from 'expo-location';
import { authClient } from '@/lib/auth-client';
import { resumeWalkOfferMonitorIfNeeded } from '@/lib/walk-offer-monitor';
import {
  clearWalkOfferSession,
  localWalkOfferDayKey,
  readWalkOfferSession,
  writeWalkOfferSession,
} from '@/lib/walk-offer-session';
import { emptyWalkOfferBout } from '@/lib/walk-offer-bout';

jest.mock('@/lib/auth-client', () => ({
  authClient: { getCookie: jest.fn() },
}));

const getCookie = jest.mocked(authClient.getCookie);
const requestForeground = jest.mocked(Location.requestForegroundPermissionsAsync);

const goal = {
  challengeId: 'c-walk',
  userChallengeId: 'uc-walk',
  targetDurationMinutes: 10,
  dayKey: localWalkOfferDayKey(),
};

describe('resumeWalkOfferMonitorIfNeeded', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await clearWalkOfferSession();
    await writeWalkOfferSession({ goal, bout: emptyWalkOfferBout() });
  });

  it('drops a leftover walk watch when nobody is signed in', async () => {
    getCookie.mockResolvedValue('');

    await resumeWalkOfferMonitorIfNeeded();

    await expect(readWalkOfferSession()).resolves.toBeNull();
    expect(requestForeground).not.toHaveBeenCalled();
  });
});
