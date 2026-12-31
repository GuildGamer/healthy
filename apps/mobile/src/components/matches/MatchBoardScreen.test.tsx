import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { apiClient } from '@/lib/api';
import { LIVE_GROUPS_QUERY_KEY } from '@/lib/home-bootstrap';
import { hasSeenMatchResult } from '@/lib/seen-match-results';
import { MatchBoardScreen } from './MatchBoardScreen';
import { listItem, liveBoard, renderWithClient, standing } from './testing/match-fixtures';

jest.mock('@/lib/api', () => ({
  API_BASE_URL: 'http://localhost:3000',
  apiClient: {
    getMatch: jest.fn(),
    cancelMatch: jest.fn(),
    leaveMatch: jest.fn(),
    reactToMatchMember: jest.fn(),
    listLiveMatches: jest.fn(),
  },
  apiQuery: {},
}));

jest.mock('@/lib/seen-match-results', () => ({
  hasSeenMatchResult: jest.fn(async () => true),
}));

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockSetParams = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    navigate: mockNavigate,
    replace: mockReplace,
    push: mockPush,
    setParams: mockSetParams,
  }),
  useLocalSearchParams: () => ({}),
  router: { replace: jest.fn(), canDismiss: () => false, dismiss: jest.fn() },
  Redirect: ({ href }: { href: string }) => {
    const { Text: MockText } = jest.requireActual('react-native');
    return <MockText testID="redirect">{href}</MockText>;
  },
}));

const mockedApi = apiClient as unknown as Record<
  'getMatch' | 'cancelMatch' | 'leaveMatch' | 'reactToMatchMember',
  jest.Mock
>;

describe('MatchBoardScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApi.reactToMatchMember.mockImplementation(async () => liveBoard());
  });

  it('leads with the podium, then what it takes to lead', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    const podium = await screen.findByTestId('match-board-podium');
    expect(screen.getByText('Total · 4 days left')).toBeOnTheScreen();
    expect(within(podium).getByText('112 minutes')).toBeOnTheScreen();
    expect(within(podium).getByText('You')).toBeOnTheScreen();
    expect(within(podium).getByTestId('match-standing-tunde')).toBeOnTheScreen();
    expect(screen.getByText('27 more minutes to take the lead')).toBeOnTheScreen();
    expect(screen.getByText('Start a walk')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('lists everyone the podium does not hold, with who has moved today', async () => {
    const board = liveBoard();
    mockedApi.getMatch.mockResolvedValue({
      ...board,
      participantCount: 6,
      standings: [
        ...board.standings,
        standing({ userId: 'kemi', displayName: 'Kemi', rank: 4, score: 20, doneToday: true }),
        standing({ userId: 'femi', displayName: 'Femi', rank: 5, score: 0 }),
        standing({ userId: 'bola', displayName: 'Bola', rank: 6, isPending: true }),
      ],
    });
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    const list = within(await screen.findByTestId('match-standings'));
    expect(list.queryByTestId('match-standing-ada')).toBeNull();
    expect(list.getByText('Done today')).toBeOnTheScreen();
    expect(list.getByText('Not yet today')).toBeOnTheScreen();
    expect(list.getByText('Invited')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('keeps the colour card until somebody scores', async () => {
    const board = liveBoard();
    mockedApi.getMatch.mockResolvedValue({
      ...board,
      standings: board.standings.map((row) => ({ ...row, score: 0 })),
    });
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    const hero = within(await screen.findByTestId('match-board-hero'));
    expect(hero.getByText('No score yet')).toBeOnTheScreen();
    expect(screen.queryByTestId('match-board-podium')).toBeNull();
    expect(screen.getByTestId('match-standing-tunde')).toBeOnTheScreen();
    await view.cleanup();
  });

  describe('in a contest played in weeks', () => {
    const inWeeks = () => {
      const board = liveBoard();
      return {
        ...board,
        weekly: {
          week: 3,
          weekCount: 4,
          endsAt: board.endsAt,
          yourTarget: 20,
          yourToday: 12,
          standings: board.standings.map((row, index) => ({
            userId: row.userId,
            rank: row.isYou ? 1 : index + 2,
            score: row.isYou ? 31 : 9 - index,
          })),
          lastWeek: null,
        },
      };
    };

    it('opens on this week’s real counts, with the whole contest one tap away', async () => {
      mockedApi.getMatch.mockResolvedValue(inWeeks());
      const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

      expect(await screen.findByText('31 minutes')).toBeOnTheScreen();
      expect(screen.getByText(/^Week 3 of 4/)).toBeOnTheScreen();
      expect(screen.getByText('8 more minutes to hit your number today')).toBeOnTheScreen();

      fireEvent.press(screen.getByTestId('match-board-view-overall'));
      expect(screen.getByText('112 minutes')).toBeOnTheScreen();
      expect(screen.getByText(/^Total · /)).toBeOnTheScreen();
      expect(screen.queryByText('31 minutes')).toBeNull();
      expect(screen.queryByText(/point/)).toBeNull();
      await view.cleanup();
    });

    it('has no tabs when there is only one race', async () => {
      mockedApi.getMatch.mockResolvedValue(liveBoard());
      const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

      await screen.findByTestId('match-board-podium');
      expect(screen.queryByTestId('match-board-view')).toBeNull();
      await view.cleanup();
    });
  });

  it('offers the cheer to a screen reader on the whole block', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    const block = await screen.findByTestId('match-standing-ada');
    expect(block.props.accessibilityActions).toEqual([{ name: 'react', label: 'Cheer Ada' }]);
    fireEvent(block, 'accessibilityAction', { nativeEvent: { actionName: 'react' } });

    expect(await screen.findByText('You cheered Ada')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('cheers a lit face with one tap', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent.press(await screen.findByLabelText('Ada'));

    await waitFor(() =>
      expect(mockedApi.reactToMatchMember).toHaveBeenCalledWith({
        matchId: 'm1',
        toUserId: 'ada',
        kind: 'cheer',
      }),
    );
    expect(await screen.findByText('You cheered Ada')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('shows the exact push before a nudge is sent', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent.press(await screen.findByLabelText('Tunde'));

    const sheet = await screen.findByTestId('match-nudge-sheet');
    expect(within(sheet).getByText('Nudge Tunde?')).toBeOnTheScreen();
    expect(within(sheet).getByText('No walk from Tunde yet today.')).toBeOnTheScreen();
    expect(within(sheet).getByText('Nurul nudged you')).toBeOnTheScreen();
    expect(within(sheet).getByText('4 days left in your walking group.')).toBeOnTheScreen();
    expect(mockedApi.reactToMatchMember).not.toHaveBeenCalled();

    fireEvent.press(within(sheet).getByTestId('match-nudge-send'));
    await waitFor(() =>
      expect(mockedApi.reactToMatchMember).toHaveBeenCalledWith({
        matchId: 'm1',
        toUserId: 'tunde',
        kind: 'nudge',
      }),
    );
    await view.cleanup();
  });

  it('says when a nudge went out instead of sending another', async () => {
    const nudged = standing({
      userId: 'tunde',
      displayName: 'Tunde',
      rank: 3,
      score: 30,
      yourReactionsToday: [{ kind: 'nudge', sentAt: '2026-10-22T10:40:00.000Z' }],
    });
    const board = liveBoard();
    mockedApi.getMatch.mockResolvedValue({
      ...board,
      standings: [...board.standings.slice(0, 2), nudged],
    });
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent.press(await screen.findByLabelText('Tunde'));

    expect(await screen.findByText(/^Nudged at .+\. Again tomorrow\.$/)).toBeOnTheScreen();
    expect(mockedApi.reactToMatchMember).not.toHaveBeenCalled();
    await view.cleanup();
  });

  it('sells the invite while nobody else has joined', async () => {
    mockedApi.getMatch.mockResolvedValue(
      liveBoard({
        participantCount: 1,
        yourScore: 0,
        standings: [standing({ userId: 'me', displayName: 'Nurul', isYou: true, isHost: true })],
      }),
    );
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    expect(await screen.findByTestId('match-waiting')).toBeOnTheScreen();
    expect(screen.getByText('Your walking group')).toBeOnTheScreen();
    expect(screen.queryByTestId('match-board-podium')).toBeNull();

    fireEvent.press(screen.getByTestId('match-share-link'));
    expect(await screen.findByTestId('match-share-destination-sheet')).toBeOnTheScreen();
    expect(screen.getByTestId('share-dest-whatsapp')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('lets a member who is not the host leave, after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    const board = liveBoard();
    mockedApi.getMatch.mockResolvedValue({
      ...board,
      standings: board.standings.map((row) => ({ ...row, isHost: row.userId === 'ada' })),
    });
    mockedApi.leaveMatch.mockResolvedValue({ live: [], ended: [] });
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent.press(await screen.findByTestId('match-nav-more'));
    fireEvent.press(await screen.findByTestId('match-leave'));
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    buttons.find((button) => button.style === 'destructive')?.onPress?.();

    await waitFor(() => expect(mockedApi.leaveMatch).toHaveBeenCalledWith({ matchId: 'm1' }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)/challenges'));
    alert.mockRestore();
    await view.cleanup();
  });

  it('draws your days as squares on a short streak', async () => {
    const board = liveBoard({ scoringMode: 'days_completed', yourScore: 2 });
    mockedApi.getMatch.mockResolvedValue({
      ...board,
      dayStrip: { dayKeys: ['2026-10-20', '2026-10-21', '2026-10-22'], todayKey: '2026-10-22' },
      standings: board.standings.map((row) =>
        row.isYou ? { ...row, movedDayKeys: ['2026-10-20', '2026-10-22'] } : row,
      ),
    });
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    expect(await screen.findByTestId('match-day-squares')).toBeOnTheScreen();
    expect(screen.getByText('Your days')).toBeOnTheScreen();
    expect(screen.getByTestId('match-day-2026-10-20-hit')).toBeOnTheScreen();
    expect(screen.getByTestId('match-day-2026-10-21')).toBeOnTheScreen();
    expect(screen.getByText('Streak · 4 days left')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('opens a member’s photo when their face is held', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent(await screen.findByLabelText('Ada'), 'longPress');

    expect(await screen.findByTestId('profile-photo-preview-image')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('opens a member’s sets from their standing row', async () => {
    mockedApi.getMatch.mockResolvedValue(liveBoard());
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    fireEvent.press(await screen.findByTestId('match-standing-ada'));

    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/matches/[matchId]/member/[userId]',
        params: { matchId: 'm1', userId: 'ada' },
      }),
    );
    await view.cleanup();
  });

  it('opens the result the first time a finished group is opened', async () => {
    (hasSeenMatchResult as jest.Mock).mockResolvedValueOnce(false);
    mockedApi.getMatch.mockResolvedValue(liveBoard({ status: 'completed', winnerUserId: 'ada' }));
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    expect(await screen.findByTestId('redirect')).toHaveTextContent('/matches/m1/result');
    await view.cleanup();
  });

  it('shows the cached name and standings while the board loads', async () => {
    let resolveBoard: (board: ReturnType<typeof liveBoard>) => void = () => undefined;
    mockedApi.getMatch.mockReturnValue(
      new Promise((resolve) => {
        resolveBoard = resolve;
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    client.setQueryData(LIVE_GROUPS_QUERY_KEY, [listItem()]);
    const view = render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <QueryClientProvider client={client}>
          <MatchBoardScreen matchId="m1" />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );

    expect(await screen.findByTestId('match-board-preview')).toBeOnTheScreen();
    expect(screen.getByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.getByTestId('match-preview-standing-ada')).toBeOnTheScreen();
    expect(screen.queryByText('Start a walk')).toBeNull();

    resolveBoard(liveBoard());
    expect(await screen.findByText('Start a walk')).toBeOnTheScreen();
    view.unmount();
    client.clear();
  });

  it('keeps the loader when the board opens with nothing cached', async () => {
    mockedApi.getMatch.mockReturnValue(new Promise(() => undefined));
    const view = renderWithClient(<MatchBoardScreen matchId="m1" />);

    expect(await screen.findByTestId('match-board-loading')).toBeOnTheScreen();
    view.unmount();
  });
});
