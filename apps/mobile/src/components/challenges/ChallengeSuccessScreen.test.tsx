import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Metrics } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { usePendingSync } from '@/lib/pending-sync-store';
import { clearPendingSharePhoto, setPendingSharePhoto } from '@/lib/share-card-session';
import { ChallengeSuccessScreen } from './ChallengeSuccessScreen';

jest.mock('@/lib/api', () => ({
  API_BASE_URL: 'http://localhost:3000',
  apiClient: {
    me: jest.fn(async () => ({
      hasMembership: true,
    freeCameraStartsRemaining: null,
      name: 'Ada',
      countryCode: 'US',
      categories: ['general'],
      proofClipLimits: {
        maxDurationSeconds: 3_600,
        maxVideoBytes: 512 * 1024 * 1024,
        maxPosterBytes: 5 * 1024 * 1024,
      },
    })),
    listTips: jest.fn(async () => ({ tips: [] })),
    listChallengeCatalog: jest.fn(async () => ({
      challenges: [],
      enrolledCount: 0,
      hasMembership: true,
    freeCameraStartsRemaining: null,
      maxRemindersPerChallenge: 3,
    })),
    getExperimentAssignment: jest.fn(async () => null),
    createMatch: jest.fn(),
    setChallengeEnrollment: jest.fn(async () => ({
      challenges: [],
      enrolledCount: 0,
      hasMembership: true,
    freeCameraStartsRemaining: null,
      maxRemindersPerChallenge: 3,
    })),
    trackAnalyticsEvent: jest.fn(async () => ({ ok: true })),
    getGymSharePhoto: jest.fn(async () => ({ photoUrl: null })),
    getActivityRun: jest.fn(async () => ({ runDays: 12 })),
  },
  apiQuery: {},
}));

jest.mock('@/lib/auth-client', () => ({
  getSessionData: jest.fn(async () => ({
    user: { emailVerified: true, name: 'Ada' },
  })),
  isEmailVerified: () => true,
}));

jest.mock('expo-router', () => {
  const push = jest.fn();
  const replace = jest.fn();
  return {
    useRouter: () => ({ push, replace }),
  };
});

jest.mock('@/lib/go-back', () => ({
  goBackOrHome: jest.fn(),
}));

jest.mock('@/lib/pending-sync-store', () => ({
  usePendingSync: jest.fn(() => ({
    pending: [],
    parked: [],
    pendingCount: 0,
    parkedCount: 0,
    pendingCountByMatchId: new Map(),
    pendingCountByMetric: new Map(),
  })),
}));

const mockGetLocalProofClip = jest.fn();

jest.mock('@/lib/proof-clip-store', () => ({
  getLocalProofClip: (clipId: string) => mockGetLocalProofClip(clipId),
  markLocalProofClipPendingUpload: jest.fn(async () => undefined),
}));

jest.mock('@/lib/proof-clip-upload', () => ({
  uploadProofClip: jest.fn(),
  queueAnyoneProofClipUpload: jest.fn(async () => true),
  discardLocalProofClip: jest.fn(async () => undefined),
}));

jest.mock('@/components/matches/share-destination', () => ({
  openShareDestination: jest.fn(async () => undefined),
}));

jest.mock('@/lib/use-reduce-motion', () => ({
  useReduceMotion: () => true,
}));

jest.mock('@/lib/haptics', () => ({
  playDoneHaptic: jest.fn(async () => undefined),
}));

const testSafeAreaMetrics: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSuccess(props: Partial<ComponentProps<typeof ChallengeSuccessScreen>> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <QueryClientProvider client={client}>
      <SafeAreaProvider initialMetrics={testSafeAreaMetrics}>
        <ChallengeSuccessScreen
          currentStreakDays={12}
          pointsAwarded={40}
          title="Gym session"
          {...props}
        />
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  clearPendingSharePhoto();
  jest.clearAllMocks();
});

describe('ChallengeSuccessScreen with a proof clip', () => {
  const clipFinish = {
    completedCount: 12,
    face: 'reps' as const,
    proofClipId: 'clip-1',
    title: 'Do 10 push-ups',
    userChallengeId: 'uc-1',
  };

  beforeEach(() => {
    mockGetLocalProofClip.mockResolvedValue({
      clipId: 'clip-1',
      fileUri: 'file:///clip.mp4',
      posterUri: 'file:///poster.jpg',
      displayCode: '42BW-A7J4',
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('makes the clip the one job: Share button, X close, no busy chrome', async () => {
    renderSuccess(clipFinish);

    expect(await screen.findByTestId('proof-clip-hero')).toBeOnTheScreen();
    expect(screen.getByTestId('challenge-success-close')).toBeOnTheScreen();
    expect(screen.getByTestId('set-share-open')).toBeOnTheScreen();
    expect(screen.queryByTestId('share-destination-row')).toBeNull();
    expect(screen.queryByTestId('share-fill-carousel')).toBeNull();
    expect(screen.queryByText('42BW-A7J4')).toBeNull();
    expect(screen.queryByTestId('proof-discard')).toBeNull();
    expect(screen.queryByTestId('proof-save-photos')).toBeNull();
    expect(screen.queryByTestId('proof-audience')).toBeNull();
    expect(screen.queryByTestId('challenge-success-done')).toBeNull();
    expect(screen.queryByTestId('proof-primary')).toBeNull();
  });

  it('shares the video from the video page, not a poster', async () => {
    const { openShareDestination } = jest.requireMock(
      '@/components/matches/share-destination',
    ) as { openShareDestination: jest.Mock };

    renderSuccess(clipFinish);
    await screen.findByTestId('proof-clip-hero');
    fireEvent.press(screen.getByTestId('set-share-open'));
    fireEvent.press(await screen.findByTestId('share-dest-overflow'));

    await waitFor(() => {
      expect(openShareDestination).toHaveBeenCalledWith(
        'overflow',
        expect.objectContaining({
          artifact: expect.objectContaining({
            kind: 'video',
            clipUri: 'file:///clip.mp4',
          }),
        }),
      );
    });
  });

  it('shows colour swatches only on the poster page and shares that card', async () => {
    const { openShareDestination } = jest.requireMock(
      '@/components/matches/share-destination',
    ) as { openShareDestination: jest.Mock };
    const { Dimensions } = require('react-native') as typeof import('react-native');
    const pageWidth = Dimensions.get('window').width - 32;

    renderSuccess(clipFinish);
    await screen.findByTestId('clip-finish-list');

    fireEvent(screen.getByTestId('clip-finish-list'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: pageWidth, y: 0 } },
    });

    expect(await screen.findByTestId('share-fill-carousel')).toBeOnTheScreen();
    expect(screen.getByTestId('clip-finish-poster')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('set-share-open'));
    fireEvent.press(await screen.findByTestId('share-dest-overflow'));

    await waitFor(() => {
      expect(openShareDestination).toHaveBeenCalledWith(
        'overflow',
        expect.objectContaining({
          artifact: expect.objectContaining({
            kind: 'image',
            posterUri: 'file://share-card.jpg',
          }),
        }),
      );
    });
  });

  it('keeps Share under the clip — tap does not push the bare viewer', async () => {
    const { useRouter } = jest.requireMock('expo-router') as {
      useRouter: () => { push: jest.Mock };
    };
    const push = useRouter().push;
    push.mockClear();

    renderSuccess(clipFinish);
    fireEvent.press(await screen.findByTestId('proof-clip-watch'));

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByTestId('set-share-open')).toBeOnTheScreen();
  });

  it('defaults the group board switch on for a group set', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: { getMatch: jest.Mock; listMatchProofClips: jest.Mock; me: jest.Mock };
    };
    apiClient.getMatch = jest.fn(async () => ({
      id: 'match-1',
      inviteUrl: 'https://beatset.tech/match/tok',
      metric: 'pushups',
      scoringMode: 'best_single',
      yourScore: 12,
      hostTitle: null,
      endsAt: null,
      standings: [],
    }));
    apiClient.listMatchProofClips = jest.fn(async () => ({ clips: [] }));
    apiClient.me = jest.fn(async () => ({
      id: 'me-1',
      hasMembership: true,
    freeCameraStartsRemaining: null,
      name: 'Ada',
      countryCode: 'US',
      categories: ['general'],
      proofClipLimits: {
        maxDurationSeconds: 3_600,
        maxVideoBytes: 512 * 1024 * 1024,
        maxPosterBytes: 5 * 1024 * 1024,
      },
    }));

    renderSuccess({ ...clipFinish, matchId: 'match-1' });

    expect(await screen.findByTestId('proof-group-board-switch')).toBeOnTheScreen();
    expect(screen.getByTestId('proof-group-board-switch')).toHaveProp('value', true);
    expect(screen.queryByTestId('proof-primary')).toBeNull();
  });

  it('says so when recording was on but the clip never landed', () => {
    renderSuccess({ ...clipFinish, proofClipId: undefined, proofFailed: true });

    expect(screen.getByText('Your proof clip didn’t save.')).toBeOnTheScreen();
    expect(screen.getByTestId('share-poster-image')).toBeOnTheScreen();
  });
});

describe('ChallengeSuccessScreen share card', () => {
  it('shows the share card after a check-in, without the points', async () => {
    renderSuccess({
      title: 'Take your preventer inhaler',
      face: 'done',
      userChallengeId: 'uc-inhaler',
    });

    expect(screen.getByTestId('share-poster-image')).toBeOnTheScreen();
    expect(screen.getByText('Take your preventer inhaler')).toBeOnTheScreen();
    expect(screen.getByText('Done')).toBeOnTheScreen();
    expect(screen.getByTestId('share-brand-lockup')).toBeOnTheScreen();
    expect(screen.getByLabelText('Beatset')).toBeOnTheScreen();
    const runLine = await screen.findByTestId('share-poster-run-line');
    expect(runLine).toBeOnTheScreen();
    expect(screen.getByText('12')).toBeOnTheScreen();
    expect(screen.getByText(' days running')).toBeOnTheScreen();
    expect(screen.queryByText('+40')).toBeNull();
    expect(screen.queryByText('points')).toBeNull();
    expect(screen.getByTestId('challenge-success-share')).toBeOnTheScreen();
  });

  it('fits the poster to the body slot like other share screens', () => {
    renderSuccess({
      title: 'Do 20 push-ups',
      face: 'reps',
      completedCount: 14,
      userChallengeId: 'uc-pushups',
    });

    fireEvent(screen.getByTestId('share-capture-slot'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 342, height: 520 } },
    });

    const poster = screen.getByTestId('share-poster-image');
    const style = Array.isArray(poster.props.style)
      ? Object.assign({}, ...poster.props.style)
      : poster.props.style;
    expect(style.width).toBe(342);
    expect(style.height).toBe(342 * 1.25);
  });

  it('uses this challenge’s run, not the account-wide streak', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: { getActivityRun: jest.Mock; me: jest.Mock };
    };
    apiClient.me.mockResolvedValue({
      hasMembership: true,
    freeCameraStartsRemaining: null,
      currentStreakDays: 40,
      name: 'Ada',
      countryCode: 'US',
      categories: ['general'],
      proofClipLimits: {
        maxDurationSeconds: 3_600,
        maxVideoBytes: 512 * 1024 * 1024,
        maxPosterBytes: 5 * 1024 * 1024,
      },
    });
    apiClient.getActivityRun.mockResolvedValue({ runDays: 5 });

    renderSuccess({
      title: 'Gym session',
      face: 'gym',
      userChallengeId: 'uc-gym',
      currentStreakDays: 40,
    });

    expect(await screen.findByTestId('share-poster-run-line')).toBeOnTheScreen();
    expect(screen.getByText('5')).toBeOnTheScreen();
    expect(screen.queryByText('40')).toBeNull();
    expect(apiClient.getActivityRun).toHaveBeenCalledWith({ userChallengeId: 'uc-gym' });
  });

  it('hides the run line on a group finish', async () => {
    renderSuccess({
      title: 'Push-ups',
      face: 'reps',
      matchId: 'match-1',
      userChallengeId: 'uc-group',
      currentStreakDays: 12,
    });

    await waitFor(() => {
      expect(screen.queryByTestId('share-poster-run-line')).toBeNull();
    });
  });

  it('uses the gym selfie as the card background, without a points poster', async () => {
    setPendingSharePhoto({ userChallengeId: 'uc-gym', photoUri: 'file://gym.jpg' });

    renderSuccess({ face: 'gym', title: 'Gym session', userChallengeId: 'uc-gym' });

    expect(screen.getByTestId('clip-finish-pager')).toBeOnTheScreen();
    expect(screen.getByTestId('gym-photo-share-image')).toHaveProp('source', {
      uri: 'file://gym.jpg',
    });
    expect(screen.getByTestId('clip-finish-poster')).toBeOnTheScreen();
    expect(screen.queryByTestId('share-poster-image')).toBeNull();
    fireEvent(screen.getByTestId('gym-photo-share-image'), 'load');
    expect(screen.getAllByText('at the gym').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('share-brand-lockup').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Beatset').length).toBeGreaterThan(0);
    expect(screen.queryByText('+40')).toBeNull();
    expect(await screen.findByTestId('set-share-open')).toBeOnTheScreen();
  });

  it('leads the background swatches with the selfie, selected by default', () => {
    setPendingSharePhoto({ userChallengeId: 'uc-gym', photoUri: 'file://gym.jpg' });

    renderSuccess({ face: 'gym', title: 'Gym session', userChallengeId: 'uc-gym' });

    expect(screen.getByText('Background')).toBeOnTheScreen();
    expect(screen.getByTestId('share-fill-photo').props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(screen.getByTestId('share-fill-gym').props.accessibilityState).toEqual(
      expect.objectContaining({ selected: false }),
    );
  });

  it('swaps the selfie for a colour and back again', () => {
    setPendingSharePhoto({ userChallengeId: 'uc-gym', photoUri: 'file://gym.jpg' });
    renderSuccess({ face: 'gym', title: 'Gym session', userChallengeId: 'uc-gym' });

    fireEvent.press(screen.getByTestId('share-fill-walk'));

    expect(screen.queryByTestId('gym-photo-share-image')).toBeNull();
    expect(screen.getByTestId('share-poster-image')).toBeOnTheScreen();
    expect(screen.getByTestId('share-fill-photo').props.accessibilityState).toEqual(
      expect.objectContaining({ selected: false }),
    );
    expect(screen.getByTestId('share-fill-walk').props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );

    fireEvent.press(screen.getByTestId('share-fill-photo'));

    expect(screen.getByTestId('gym-photo-share-image')).toBeOnTheScreen();
    expect(screen.queryByTestId('share-poster-image')).toBeNull();
  });

  it('exports the selfie card, or the colour card once a colour is chosen', async () => {
    setPendingSharePhoto({ userChallengeId: 'uc-gym', photoUri: 'file://gym.jpg' });
    renderSuccess({ face: 'gym', title: 'Gym session', userChallengeId: 'uc-gym' });
    const capturedHostTestID = () => {
      const [lastHost] = (captureRef as jest.Mock).mock.calls.at(-1) as [
        { current: { props: { testID: string } } },
      ];
      return lastHost.current.props.testID;
    };

    fireEvent.press(screen.getByTestId('set-share-open'));
    await waitFor(() => expect(captureRef).toHaveBeenCalledTimes(1));
    expect(capturedHostTestID()).toBe('gym-photo-share-capture-host');

    fireEvent.press(screen.getByTestId('share-fill-walk'));
    fireEvent.press(screen.getByTestId('set-share-open'));
    await waitFor(() => expect(captureRef).toHaveBeenCalledTimes(2));
    expect(capturedHostTestID()).toBe('share-poster-capture-host');
  });

  it('keeps the plain card when the selfie belongs to a different finish', () => {
    setPendingSharePhoto({ userChallengeId: 'uc-yesterday', photoUri: 'file://gym.jpg' });

    renderSuccess({ face: 'gym', title: 'Gym session', userChallengeId: 'uc-gym' });

    expect(screen.getByTestId('share-poster-image')).toBeOnTheScreen();
    expect(screen.queryByTestId('gym-photo-share-image')).toBeNull();
    expect(screen.getByText('at the gym')).toBeOnTheScreen();
  });

  it('puts the push-up count on the share card', () => {
    renderSuccess({
      completedCount: 25,
      targetCount: 20,
      title: 'Do 20 push-ups',
      pointsAwarded: 150,
      face: 'reps',
    });

    expect(screen.getByText('25')).toBeOnTheScreen();
    expect(screen.getByText('push-ups')).toBeOnTheScreen();
    expect(screen.getByText('Do 20 push-ups')).toBeOnTheScreen();
    expect(screen.queryByText('Goal')).toBeNull();
    expect(screen.queryByText('Counted by camera')).toBeNull();
    expect(screen.queryByText('+150')).toBeNull();
  });

  it('does not claim camera counting for a non-rep habit', () => {
    renderSuccess({ title: 'Walk 20 minutes', face: 'done' });

    expect(screen.queryByText('Counted by camera')).toBeNull();
    expect(screen.queryByText('+40')).toBeNull();
  });

  it('keeps a quiet way out while the experiment assignment loads', () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: { getExperimentAssignment: jest.Mock };
    };
    apiClient.getExperimentAssignment.mockReturnValueOnce(new Promise(() => undefined));

    renderSuccess({ completedCount: 20, title: 'Do 20 push-ups' });

    expect(screen.getByTestId('challenge-success-assigning')).toBeOnTheScreen();
    expect(screen.getByText('Not now')).toBeOnTheScreen();
    expect(screen.queryByTestId('challenge-success-membership')).toBeNull();
  });

  it('shares a match set and returns to the board', async () => {
    renderSuccess({
      completedCount: 25,
      matchId: 'm1',
      matchMetric: 'pushups',
      pointsAwarded: 0,
      title: 'Best single set',
    });

    expect(screen.getByText('25')).toBeOnTheScreen();
    expect(screen.getByText('Best single set')).toBeOnTheScreen();
    expect(screen.getByText('push-ups')).toBeOnTheScreen();
    expect(screen.queryByText('Group set.')).toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId('challenge-success-share')).toBeOnTheScreen();
    });
    fireEvent.press(screen.getByTestId('set-share-open'));
    expect(screen.queryByTestId('share-dest-challenge')).toBeNull();
    expect(screen.getByText('Not now')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('challenge-success-done'));
    const { goBackOrHome } = jest.requireMock('@/lib/go-back') as {
      goBackOrHome: jest.Mock;
    };
    const { useRouter } = jest.requireMock('expo-router') as {
      useRouter: () => { replace: jest.Mock };
    };
    await waitFor(() => {
      expect(goBackOrHome).toHaveBeenCalledWith('/matches/m1');
    });
    expect(useRouter().replace).not.toHaveBeenCalledWith('/matches/m1');
  });

  it('shows challenge-a-friend as the primary treatment CTA', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: {
        getExperimentAssignment: jest.Mock;
      };
    };
    apiClient.getExperimentAssignment.mockResolvedValueOnce({
      experimentId: 'exp1',
      experimentKey: 'challenge_referral_v1',
      variantId: 'v1',
      variantKey: 'treatment',
      configuration: { completionCta: 'challenge_friend_primary' },
      assignedAt: new Date().toISOString(),
    });

    renderSuccess({
      completedCount: 20,
      userChallengeId: 'uc-1',
      title: 'Do 20 push-ups',
      pointsAwarded: 150,
    });

    await waitFor(() => {
      expect(screen.getByTestId('set-share-open')).toBeOnTheScreen();
    });
    expect(screen.getByText('Think a friend can beat you?')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('set-share-open'));
    expect(await screen.findByTestId('share-dest-challenge')).toBeOnTheScreen();
    expect(screen.getByLabelText('Challenge')).toBeOnTheScreen();
    expect(screen.getByTestId('challenge-success-share')).toBeOnTheScreen();
    expect(screen.getByText('Not now')).toBeOnTheScreen();
  });

  it('offers challenge-a-friend whenever a counted set is eligible', async () => {
    renderSuccess({ completedCount: 20, title: 'Do 20 push-ups' });

    await waitFor(() => {
      expect(screen.getByTestId('set-share-open')).toBeOnTheScreen();
    });
    fireEvent.press(screen.getByTestId('set-share-open'));
    expect(await screen.findByTestId('share-dest-challenge')).toBeOnTheScreen();
    expect(screen.getByTestId('challenge-success-share')).toBeOnTheScreen();
    expect(screen.getByText('Not now')).toBeOnTheScreen();
  });

  it('pairs the membership link with dismiss for non-members', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: { me: jest.Mock };
    };
    apiClient.me.mockResolvedValueOnce({
      hasMembership: false,
    freeCameraStartsRemaining: 2,
      name: 'Ada',
      countryCode: 'US',
      categories: ['general'],
    });

    renderSuccess();

    await waitFor(() => {
      expect(screen.getByTestId('challenge-success-membership')).toBeOnTheScreen();
    });
    expect(screen.getByTestId('challenge-success-done')).toBeOnTheScreen();
  });

  it('offers challenge-a-friend after a practice set too', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: {
        getExperimentAssignment: jest.Mock;
      };
    };
    apiClient.getExperimentAssignment.mockResolvedValueOnce({
      experimentId: 'exp1',
      experimentKey: 'challenge_referral_v1',
      variantId: 'v1',
      variantKey: 'treatment',
      configuration: { completionCta: 'challenge_friend_primary' },
      assignedAt: new Date().toISOString(),
    });

    renderSuccess({
      completedCount: 30,
      practice: true,
      pointsAwarded: 0,
      title: 'Extra set',
    });

    await waitFor(() => {
      expect(screen.getByTestId('set-share-open')).toBeOnTheScreen();
    });
    fireEvent.press(screen.getByTestId('set-share-open'));
    expect(await screen.findByTestId('share-dest-challenge')).toBeOnTheScreen();
  });

  it('hides share after a missed photo check', () => {
    renderSuccess({ penaltyApplied: 25, pointsAwarded: 0 });

    expect(screen.queryByTestId('share-poster-image')).toBeNull();
    expect(screen.queryByTestId('challenge-success-share')).toBeNull();
    expect(screen.getByText('Photo check missed')).toBeOnTheScreen();
    expect(screen.getByTestId('challenge-success-done')).toBeOnTheScreen();
  });

  it('shares a captured card image', async () => {
    const { openShareDestination } = jest.requireMock(
      '@/components/matches/share-destination',
    ) as { openShareDestination: jest.Mock };

    renderSuccess();

    await waitFor(() => {
      expect(screen.getByTestId('challenge-success-share')).toBeOnTheScreen();
    });

    fireEvent.press(screen.getByTestId('set-share-open'));
    fireEvent.press(await screen.findByTestId('share-dest-overflow'));

    await waitFor(() => {
      expect(captureRef).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          format: 'png',
          quality: 1,
          width: 1080,
        }),
      );
      expect(openShareDestination).toHaveBeenCalledWith(
        'overflow',
        expect.objectContaining({
          artifact: { kind: 'image', posterUri: 'file://share-card.jpg' },
        }),
      );
    });
  });
});

describe('ChallengeSuccessScreen goal ladder', () => {
  it('offers the next push-up goal at streak 3 with goal 5', async () => {
    renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 3,
      targetCount: 5,
      completedCount: 5,
      title: 'Do 5 push-ups',
      userChallengeId: 'uc-push',
    });

    await waitFor(() => {
      expect(screen.getByTestId('goal-ladder-offer')).toBeOnTheScreen();
    });
    expect(screen.getByText('Ready for 8 push-ups?')).toBeOnTheScreen();
  });

  it('names the ladder goal in the exercise unit', async () => {
    renderSuccess({
      activityKey: 'squats',
      challengeId: 'c-squats',
      currentStreakDays: 3,
      targetCount: 5,
      completedCount: 5,
      title: 'Do 5 squats',
      userChallengeId: 'uc-squats',
    });

    await waitFor(() => {
      expect(screen.getByTestId('goal-ladder-offer')).toBeOnTheScreen();
    });
    expect(screen.getByText('Ready for 8 squats?')).toBeOnTheScreen();
  });

  it('hides the ladder for practice, matches, custom goals, and off-gate streaks', () => {
    const { unmount: unmountPractice } = renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 3,
      targetCount: 5,
      practice: true,
    });
    expect(screen.queryByTestId('goal-ladder-offer')).toBeNull();
    unmountPractice();

    const { unmount: unmountMatch } = renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 3,
      targetCount: 5,
      matchId: 'm1',
    });
    expect(screen.queryByTestId('goal-ladder-offer')).toBeNull();
    unmountMatch();

    const { unmount: unmountCustom } = renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 3,
      targetCount: 20,
    });
    expect(screen.queryByTestId('goal-ladder-offer')).toBeNull();
    unmountCustom();

    renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 4,
      targetCount: 5,
    });
    expect(screen.queryByTestId('goal-ladder-offer')).toBeNull();
  });

  it('accepts the ladder bump via enrollment', async () => {
    const { apiClient } = jest.requireMock('@/lib/api') as {
      apiClient: { setChallengeEnrollment: jest.Mock };
    };

    renderSuccess({
      activityKey: 'pushups',
      challengeId: 'c-push',
      currentStreakDays: 3,
      targetCount: 5,
      completedCount: 5,
      title: 'Do 5 push-ups',
      userChallengeId: 'uc-push',
    });

    await waitFor(() => {
      expect(screen.getByTestId('goal-ladder-accept')).toBeOnTheScreen();
    });

    fireEvent.press(screen.getByTestId('goal-ladder-accept'));

    await waitFor(() => {
      expect(apiClient.setChallengeEnrollment).toHaveBeenCalledWith({
        challengeId: 'c-push',
        isEnrolled: true,
        targetCount: 8,
      });
    });

    await waitFor(() => {
      expect(screen.queryByTestId('goal-ladder-offer')).toBeNull();
    });
  });
});

describe('ChallengeSuccessScreen sync status', () => {
  beforeEach(() => {
    mockGetLocalProofClip.mockResolvedValue(null);
  });

  it('shows saved-on-phone while a set is still syncing', async () => {
    jest.mocked(usePendingSync).mockReturnValue({
      pending: [{} as never],
      parked: [],
      pendingCount: 1,
      parkedCount: 0,
      pendingCountByMatchId: new Map(),
      pendingCountByMetric: new Map(),
    });

    renderSuccess({
      completedCount: 12,
      face: 'reps',
      syncing: true,
      title: 'Do 10 push-ups',
    });

    await waitFor(() => {
      expect(screen.getByTestId('challenge-success-sync')).toBeOnTheScreen();
    });
    expect(screen.getByText('Saved on your phone · syncing')).toBeOnTheScreen();
  });

  it('shows Saved once the outbox has cleared', async () => {
    jest.mocked(usePendingSync).mockReturnValue({
      pending: [],
      parked: [],
      pendingCount: 0,
      parkedCount: 0,
      pendingCountByMatchId: new Map(),
      pendingCountByMetric: new Map(),
    });

    renderSuccess({
      completedCount: 12,
      face: 'reps',
      syncing: true,
      title: 'Do 10 push-ups',
    });

    await waitFor(() => {
      expect(screen.getByText('Saved')).toBeOnTheScreen();
    });
  });
});
