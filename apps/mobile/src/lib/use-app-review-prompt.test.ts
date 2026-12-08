import { attemptAppReviewPrompt } from './use-app-review-prompt';
import { requestInAppReview } from './app-review';
import {
  markAppReviewPromptAttemptedThisSession,
  resetAppReviewSessionFlags,
  wasAppReviewPromptAttemptedThisSession,
} from './app-review-session';
import { loadAppReviewState, saveAppReviewState } from './app-review-store';

jest.mock('./app-review', () => ({
  requestInAppReview: jest.fn(),
}));

jest.mock('./app-review-store', () => ({
  loadAppReviewState: jest.fn(),
  saveAppReviewState: jest.fn(),
}));

const requestInAppReviewMock = requestInAppReview as jest.MockedFunction<typeof requestInAppReview>;
const loadAppReviewStateMock = loadAppReviewState as jest.MockedFunction<typeof loadAppReviewState>;
const saveAppReviewStateMock = saveAppReviewState as jest.MockedFunction<typeof saveAppReviewState>;

const NOW = new Date('2026-09-20T12:00:00.000Z');

function eligibleInput() {
  return {
    userId: 'user-1',
    dayKey: '2026-09-20',
    winLocked: true,
    completedCountToday: 2,
    currentStreakDays: 1,
    now: NOW,
  };
}

describe('attemptAppReviewPrompt', () => {
  beforeEach(() => {
    resetAppReviewSessionFlags();
    requestInAppReviewMock.mockReset();
    loadAppReviewStateMock.mockReset();
    saveAppReviewStateMock.mockReset();
    loadAppReviewStateMock.mockResolvedValue(null);
    saveAppReviewStateMock.mockResolvedValue(undefined);
  });

  it('requests a review and saves cooldown state when the OS accepts', async () => {
    requestInAppReviewMock.mockResolvedValue(true);

    await expect(attemptAppReviewPrompt(eligibleInput())).resolves.toEqual({
      outcome: 'requested',
    });

    expect(wasAppReviewPromptAttemptedThisSession()).toBe(true);
    expect(requestInAppReviewMock).toHaveBeenCalledTimes(1);
    expect(saveAppReviewStateMock).toHaveBeenCalledTimes(1);
    expect(saveAppReviewStateMock).toHaveBeenCalledWith('user-1', {
      lastPromptedAt: NOW.toISOString(),
      lastPromptDayKey: '2026-09-20',
      lastPromptedStreakMilestone: null,
    });
  });

  it('marks the session but does not save cooldown when the OS is unavailable', async () => {
    requestInAppReviewMock.mockResolvedValue(false);

    await expect(attemptAppReviewPrompt(eligibleInput())).resolves.toEqual({
      outcome: 'unavailable',
    });

    expect(wasAppReviewPromptAttemptedThisSession()).toBe(true);
    expect(requestInAppReviewMock).toHaveBeenCalledTimes(1);
    expect(saveAppReviewStateMock).not.toHaveBeenCalled();
  });

  it('skips when not eligible and neither requests nor saves', async () => {
    await expect(
      attemptAppReviewPrompt({
        ...eligibleInput(),
        winLocked: false,
        completedCountToday: 1,
        currentStreakDays: 1,
      }),
    ).resolves.toEqual({ outcome: 'skipped', reason: 'minimum_usage' });

    expect(wasAppReviewPromptAttemptedThisSession()).toBe(false);
    expect(requestInAppReviewMock).not.toHaveBeenCalled();
    expect(saveAppReviewStateMock).not.toHaveBeenCalled();
  });

  it('skips a second try in the same session without calling the OS again', async () => {
    markAppReviewPromptAttemptedThisSession();

    await expect(attemptAppReviewPrompt(eligibleInput())).resolves.toEqual({
      outcome: 'skipped',
      reason: 'already_attempted_this_session',
    });

    expect(requestInAppReviewMock).not.toHaveBeenCalled();
    expect(saveAppReviewStateMock).not.toHaveBeenCalled();
  });

  it('saves a streak milestone when that is the trigger', async () => {
    requestInAppReviewMock.mockResolvedValue(true);

    await expect(
      attemptAppReviewPrompt({
        ...eligibleInput(),
        winLocked: false,
        completedCountToday: 1,
        currentStreakDays: 7,
      }),
    ).resolves.toEqual({ outcome: 'requested' });

    expect(saveAppReviewStateMock).toHaveBeenCalledWith('user-1', {
      lastPromptedAt: NOW.toISOString(),
      lastPromptDayKey: null,
      lastPromptedStreakMilestone: 7,
    });
  });
});
