import { badgeDefinitionById } from '@product/contract';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { apiClient } from '@/lib/api';
import { markMatchResultSeen } from '@/lib/seen-match-results';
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

const hidden = { includeHiddenElements: true };

async function tapNext(label: string) {
  fireEvent.press(await screen.findByRole('button', { name: label }));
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
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/badges/share',
        params: expect.objectContaining({ badgeId: 'champion' }),
      }),
    );
    await view.cleanup();
  });

  it('leaves badges from other contests, and retired awards, out of it', async () => {
    const honor = {
      kind: 'comeback' as const,
      userId: 'me',
      displayName: 'Nurul',
      title: 'Comeback King!',
      proof: '4th → 1st',
      shareText: 'x',
      palette: 'comeback',
    };
    mockedApi.getMatch.mockResolvedValue({ ...wonBoard(), honors: [honor] });
    mockedApi.badges.pending.mockResolvedValue({
      events: [championEvent('another'), { ...championEvent(), badgeId: 'comeback' }],
    });
    const view = renderWithClient(<MatchResultScreen matchId="m1" />);

    await tapNext('See how you did');
    expect(screen.getByLabelText('Won it by 9.')).toBeOnTheScreen();
    expect(screen.queryByText(/Comeback/, hidden)).toBeNull();
    expect(mockedApi.badges.markSeen).not.toHaveBeenCalled();
    await view.cleanup();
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
    const card = screen.getByTestId('match-recap-card', hidden);
    expect(within(card).getByText('1st', hidden)).toBeOnTheScreen();
    expect(within(card).queryByText(/Ada|Kemi|Tunde/, hidden)).toBeNull();

    fireEvent.press(screen.getByTestId('match-result-share'));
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
});
