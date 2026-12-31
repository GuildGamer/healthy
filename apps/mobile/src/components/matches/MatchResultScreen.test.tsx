import type { MatchHonor } from '@product/client';
import { badgeDefinitionById } from '@product/contract';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { Dimensions, Share } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { captureRef } from 'react-native-view-shot';
import { apiClient } from '@/lib/api';
import { markMatchResultSeen } from '@/lib/seen-match-results';
import { RESULT_COPY } from './match-copy';
import { MatchResultScreen } from './MatchResultScreen';
import { liveBoard, renderWithClient, standing } from './testing/match-fixtures';

jest.mock('@/lib/api', () => ({
  API_BASE_URL: 'http://localhost:3000',
  apiClient: {
    getMatch: jest.fn(),
    saveCrew: jest.fn(),
    createMatch: jest.fn(),
    badges: { pending: jest.fn(), markSeen: jest.fn() },
  },
  apiQuery: {},
}));

jest.mock('@/lib/seen-match-results', () => ({
  markMatchResultSeen: jest.fn(async () => undefined),
}));

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
}));

const mockedApi = apiClient as unknown as Record<
  'getMatch' | 'saveCrew' | 'createMatch',
  jest.Mock
> & { badges: Record<'pending' | 'markSeen', jest.Mock> };

const DAY_MS = 86_400_000;
const SCREEN_WIDTH = Dimensions.get('window').width;

function wonBoard() {
  const startsAt = new Date(Date.now() - 8 * DAY_MS);
  return liveBoard({
    status: 'completed',
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + 7 * DAY_MS).toISOString(),
    winnerUserId: 'me',
    yourScore: 140,
    canSaveCrew: true,
    standings: [
      standing({
        userId: 'me',
        displayName: 'Nurul',
        isYou: true,
        isHost: true,
        rank: 1,
        score: 140,
      }),
      standing({ userId: 'ada', displayName: 'Ada', rank: 2, score: 131 }),
      standing({ userId: 'kemi', displayName: 'Kemi', rank: 3, score: 96 }),
      standing({ userId: 'tunde', displayName: 'Tunde', rank: 4, score: 60 }),
    ],
  });
}

/** Someone else won, you came second of four. */
function lostBoard() {
  const won = wonBoard();
  return {
    ...won,
    winnerUserId: 'ada',
    canSaveCrew: false,
    standings: [
      standing({ userId: 'ada', displayName: 'Ada', rank: 1, score: 149 }),
      { ...won.standings[0]!, rank: 2 },
      ...won.standings.slice(2),
    ],
  };
}

function championEvent(sourceId = 'm1') {
  return {
    id: 'event-1',
    badgeId: 'champion',
    badge: badgeDefinitionById('champion')!,
    level: 0,
    sourceKind: 'match_settled',
    sourceId,
    proofClipId: null,
    createdAt: new Date().toISOString(),
    rarity: null,
  };
}

function honor(kind: MatchHonor['kind'], userId: string, displayName: string, proof: string) {
  return { kind, userId, displayName, title: 'x', proof, shareText: 'x', palette: kind };
}

const hidden = { includeHiddenElements: true };

async function tapNext(label: string) {
  fireEvent.press(await screen.findByRole('button', { name: label }));
}

const LEFT = 40;
/** Past the left third, so the middle of the screen goes on too. */
const RIGHT = SCREEN_WIDTH / 2;

type TapZone =
  'match-result-tap' | 'match-result-board-heading-tap' | 'match-result-board-foot-tap';

async function tapAt(absoluteX: number, zone: TapZone = 'match-result-tap') {
  await act(async () => {
    fireGestureHandler(getByGestureTestId(zone), [
      { state: State.BEGAN, absoluteX },
      { state: State.ACTIVE, absoluteX },
      { state: State.END, absoluteX },
    ]);
  });
}

function expectStep(step: number, total: number) {
  expect(screen.getByTestId('match-result-progress')).toHaveProp(
    'accessibilityLabel',
    RESULT_COPY.step(step, total),
  );
}

describe('MatchResultScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApi.badges.pending.mockResolvedValue({ events: [] });
    mockedApi.badges.markSeen.mockResolvedValue({ seenIds: [] });
  });

  it('goes from the podium, to your place, to the final board', async () => {
    mockedApi.getMatch.mockResolvedValue(lostBoard());
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    expect(await screen.findByTestId('match-result-headline')).toHaveTextContent('Ada took it.');
    expect(screen.getByText('By 9 minutes.')).toBeOnTheScreen();
    expect(markMatchResultSeen).toHaveBeenCalledWith('m1');
    expect(screen.queryByTestId('match-run-it-back')).toBeNull();

    await tapNext('See how you did');
    expect(screen.getByLabelText('9 off the top.')).toBeOnTheScreen();
    expect(screen.getByText('9 ahead')).toBeOnTheScreen();
    expect(screen.getByText('44 behind')).toBeOnTheScreen();

    await tapNext('See everyone');
    expect(screen.getByText('Final board')).toBeOnTheScreen();
    expect(screen.getByTestId('match-standing-tunde')).toBeOnTheScreen();
    expect(screen.getByTestId('match-run-it-back')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('hands over a badge this contest earned, once', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    mockedApi.badges.pending.mockResolvedValue({ events: [championEvent()] });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See what you won');
    expect(screen.getByText('You earned a badge')).toBeOnTheScreen();
    expect(screen.getByTestId('match-result-badge-champion')).toBeOnTheScreen();
    expect(mockedApi.badges.markSeen).toHaveBeenCalledWith({ eventIds: ['event-1'] });

    fireEvent.press(screen.getByTestId('match-result-share'));
    fireEvent(screen.getByTestId('match-result-share-room'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 520 } },
    });
    expect(screen.getByLabelText('Champion, card 1 of 2')).toBeOnTheScreen();
    expect(screen.getByLabelText('You came 1st, card 2 of 2')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('says your accolade in words, and never as a badge', async () => {
    const honors = [
      honor('comeback', 'me', 'Nurul', '4th → 2nd'),
      honor('best_set', 'me', 'Nurul', '40 in one go'),
      honor('biggest_day', 'kemi', 'Kemi', '52 in one day'),
    ];
    mockedApi.getMatch.mockResolvedValue({ ...lostBoard(), honors });
    mockedApi.badges.pending.mockResolvedValue({
      events: [championEvent('another'), { ...championEvent(), badgeId: 'comeback' }],
    });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    expect(screen.getByText('Comeback King · 4th to 2nd')).toBeOnTheScreen();
    expect(screen.queryByText('You earned a badge')).toBeNull();
    expect(screen.queryByTestId(/match-result-badge/, hidden)).toBeNull();
    expect(mockedApi.badges.markSeen).not.toHaveBeenCalled();

    await tapNext('See everyone');
    expect(screen.getByTestId('match-standing-accolade-me')).toHaveTextContent(
      'Comeback King · 4th to 2nd',
    );
    expect(screen.getByTestId('match-standing-accolade-kemi')).toHaveTextContent(
      'Day crusher · 52 minutes in one day',
    );
    expect(screen.queryByTestId('match-standing-accolade-tunde')).toBeNull();
    await view.cleanup();
  });

  it('throws confetti only when you won', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    const won = renderWithClient(<MatchResultScreen matchId="m1" />);
    expect(await screen.findByTestId('match-result-confetti', hidden)).toBeOnTheScreen();
    await won.cleanup();

    mockedApi.getMatch.mockResolvedValue(lostBoard());
    const lost = renderWithClient(<MatchResultScreen matchId="m1" />);
    await screen.findByTestId('match-result-headline');
    expect(screen.queryByTestId('match-result-confetti', hidden)).toBeNull();
    await lost.cleanup();
  });

  it('still plays when badges cannot be read', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    mockedApi.badges.pending.mockRejectedValue(new Error('offline'));
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    expect(screen.getByLabelText('Won it by 9.')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('is one quiet page when nobody scored', async () => {
    const won = wonBoard();
    mockedApi.getMatch.mockResolvedValue({
      ...won,
      winnerUserId: null,
      standings: won.standings.map((row) => ({ ...row, score: 0 })),
    });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    expect(await screen.findByLabelText('Nobody scored.')).toBeOnTheScreen();
    expect(screen.getByTestId('match-run-it-back')).toBeOnTheScreen();
    expect(screen.queryByTestId('match-result-share')).toBeNull();
    await view.cleanup();
  });

  it('shares your place as an image that names nobody else', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    fireEvent.press(screen.getByTestId('match-result-share'));
    const picker = screen.getByTestId('match-result-share-picker');
    expect(within(picker).getAllByText('1st', hidden)).not.toHaveLength(0);
    expect(within(picker).queryByText(/Ada|Kemi|Tunde/, hidden)).toBeNull();

    fireEvent.press(screen.getByTestId('match-result-share-send'));
    fireEvent.press(await screen.findByTestId('share-dest-overflow'));
    await waitFor(() =>
      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        'file://share-card.jpg',
        expect.objectContaining({ mimeType: 'image/png' }),
      ),
    );
    await view.cleanup();
  });

  it('says so when the image cannot be made', async () => {
    (captureRef as jest.Mock).mockRejectedValueOnce(new Error('no surface'));
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    fireEvent.press(screen.getByTestId('match-result-share'));
    fireEvent.press(screen.getByTestId('match-result-share-send'));

    expect(await screen.findByText('Couldn’t make that image. Try again.')).toBeOnTheScreen();
    expect(share).not.toHaveBeenCalled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    share.mockRestore();
    await view.cleanup();
  });

  it('saves the crew from the final board in one tap', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    mockedApi.saveCrew.mockResolvedValue({ crew: { id: 'crew-1' }, alreadyExisted: false });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    await tapNext('See everyone');
    fireEvent.press(screen.getByTestId('match-save-crew'));

    await waitFor(() => expect(mockedApi.saveCrew).toHaveBeenCalledWith({ matchId: 'm1' }));
    expect(await screen.findByText('Crew saved')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('runs it back with the same rules and people, through a saved crew', async () => {
    mockedApi.getMatch.mockResolvedValue(wonBoard());
    mockedApi.saveCrew.mockResolvedValue({ crew: { id: 'crew-1' }, alreadyExisted: true });
    mockedApi.createMatch.mockResolvedValue({
      match: liveBoard({ id: 'again' }),
      invite: { token: 't', url: 'u' },
    });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    await tapNext('See everyone');
    fireEvent.press(screen.getByTestId('match-run-it-back'));
    expect(await screen.findByText('Same again?')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('match-rerun-start'));

    await waitFor(() =>
      expect(mockedApi.createMatch).toHaveBeenCalledWith({
        window: 'week',
        metric: 'walk',
        scoringMode: 'cumulative_total',
        dailyScope: 'any_challenge',
        crewId: 'crew-1',
        parentMatchId: 'm1',
      }),
    );
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith({
        pathname: '/matches/[matchId]',
        params: { matchId: 'again' },
      }),
    );
    await view.cleanup();
  });

  describe('tapping the sides', () => {
    it('goes on with the right and back with the left, and stops at both ends', async () => {
      mockedApi.getMatch.mockResolvedValue(lostBoard());
      const view = renderWithClient(<MatchResultScreen matchId="m1" />);
      await screen.findByTestId('match-result-headline');

      await tapAt(LEFT);
      expectStep(1, 3);

      await tapAt(RIGHT);
      expectStep(2, 3);
      expect(screen.getByLabelText('9 off the top.')).toBeOnTheScreen();

      await tapAt(RIGHT);
      expectStep(3, 3);
      expect(screen.getByText('Final board')).toBeOnTheScreen();

      await tapAt(RIGHT, 'match-result-board-heading-tap');
      await tapAt(RIGHT, 'match-result-board-foot-tap');
      expectStep(3, 3);

      await tapAt(LEFT, 'match-result-board-heading-tap');
      expectStep(2, 3);
      expect(screen.getByLabelText('9 off the top.')).toBeOnTheScreen();

      await tapAt(LEFT);
      expectStep(1, 3);
      expect(screen.getByTestId('match-result-headline')).toHaveTextContent('Ada took it.');
      expect(screen.queryByLabelText('9 off the top.')).toBeNull();

      await tapNext('See how you did');
      await tapNext('See everyone');
      expectStep(3, 3);
      await tapAt(LEFT, 'match-result-board-foot-tap');
      expectStep(2, 3);
      await view.cleanup();
    });

    it('keeps the badge you were handed when you go back, and marks it seen once', async () => {
      mockedApi.getMatch.mockResolvedValue(wonBoard());
      mockedApi.badges.pending.mockResolvedValue({ events: [championEvent()] });
      const view = renderWithClient(<MatchResultScreen matchId="m1" />);
      await screen.findByRole('button', { name: 'See what you won' });

      await tapAt(RIGHT);
      expect(screen.getByText('You earned a badge')).toBeOnTheScreen();
      expect(mockedApi.badges.markSeen).toHaveBeenCalledWith({ eventIds: ['event-1'] });

      mockedApi.badges.pending.mockResolvedValue({ events: [] });
      await tapAt(LEFT);
      expect(screen.queryByText('You earned a badge')).toBeNull();
      expect(screen.queryByTestId('match-result-confetti', hidden)).toBeNull();
      // The badge turns back into your face, then leaves the stage.
      await waitFor(
        () => expect(screen.queryByTestId('match-result-badge-champion', hidden)).toBeNull(),
        { timeout: 3000 },
      );

      await tapAt(RIGHT);
      expect(screen.getByText('You earned a badge')).toBeOnTheScreen();
      expect(mockedApi.badges.markSeen).toHaveBeenCalledTimes(1);
      expect(mockedApi.badges.pending).toHaveBeenCalledTimes(1);
      await view.cleanup();
    });

    it('waits while the share picker is open, and close still leaves', async () => {
      mockedApi.getMatch.mockResolvedValue(wonBoard());
      const view = renderWithClient(<MatchResultScreen matchId="m1" />);
      await screen.findByTestId('match-result-headline');

      await tapAt(RIGHT);
      fireEvent.press(screen.getByTestId('match-result-share'));
      expect(screen.getByTestId('match-result-share-picker')).toBeOnTheScreen();
      await tapAt(RIGHT);
      await tapAt(LEFT);
      fireEvent.press(screen.getByTestId('match-result-share-close'));
      expectStep(2, 3);

      await tapAt(LEFT);
      expectStep(1, 3);
      fireEvent.press(screen.getByTestId('match-result-close'));
      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/matches/m1'));
      await view.cleanup();
    });

    it('waits while Run it back is open', async () => {
      mockedApi.getMatch.mockResolvedValue(wonBoard());
      const view = renderWithClient(<MatchResultScreen matchId="m1" />);
      await screen.findByTestId('match-result-headline');

      await tapAt(RIGHT);
      await tapAt(RIGHT);
      fireEvent.press(screen.getByTestId('match-run-it-back'));
      expect(await screen.findByText('Same again?')).toBeOnTheScreen();
      await tapAt(LEFT, 'match-result-board-heading-tap');
      expect(screen.getByText('Final board', hidden)).toBeOnTheScreen();
      await view.cleanup();
    });

    it('leaves a standing to open its own page', async () => {
      mockedApi.getMatch.mockResolvedValue(lostBoard());
      const view = renderWithClient(<MatchResultScreen matchId="m1" />);
      await screen.findByTestId('match-result-headline');

      await tapAt(RIGHT);
      await tapAt(RIGHT);
      fireEvent.press(screen.getByTestId('match-standing-tunde'));
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/matches/[matchId]/member/[userId]',
        params: { matchId: 'm1', userId: 'tunde' },
      });
      expectStep(3, 3);
      await view.cleanup();
    });
  });
});
