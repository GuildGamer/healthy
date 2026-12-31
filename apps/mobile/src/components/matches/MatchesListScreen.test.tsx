import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { apiClient } from '@/lib/api';
import { LIVE_GROUPS_QUERY_KEY, PAST_GROUPS_SUMMARY_QUERY_KEY } from '@/lib/home-bootstrap';
import { MatchesListScreen } from './MatchesListScreen';
import { listItem, renderWithClient } from './testing/match-fixtures';

jest.mock('@/lib/api', () => ({
  API_BASE_URL: 'http://localhost:3000',
  apiClient: { listLiveMatches: jest.fn(), getPastGroupsSummary: jest.fn() },
  apiQuery: {},
}));

const mockNavigate = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate, push: mockPush }),
}));

const mockedApi = apiClient as unknown as {
  listLiveMatches: jest.Mock;
  getPastGroupsSummary: jest.Mock;
};

const testSafeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderWithSeed(seed: (client: QueryClient) => void) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 30_000 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  seed(client);
  const view = render(
    <SafeAreaProvider initialMetrics={testSafeAreaMetrics}>
      <QueryClientProvider client={client}>
        <MatchesListScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );

  return {
    ...view,
    cleanup: () => {
      view.unmount();
      client.clear();
    },
  };
}

describe('MatchesListScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApi.getPastGroupsSummary.mockResolvedValue({ endedCount: 0, wonCount: 0 });
  });

  it('shows who has done today in each live group, and your place', async () => {
    mockedApi.listLiveMatches.mockResolvedValue({ live: [listItem()] });
    const view = renderWithClient(<MatchesListScreen />);

    expect(await screen.findByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.getByText('2 of 3 today')).toBeOnTheScreen();
    expect(screen.getByText('2nd')).toBeOnTheScreen();
    expect(screen.getByTestId('match-faces-m1-tunde')).toBeOnTheScreen();
    expect(screen.getByTestId('matches-verify-clip')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('open-match-m1'));
    expect(mockNavigate).toHaveBeenCalledWith('/matches/m1');
    fireEvent.press(screen.getByTestId('matches-verify-clip'));
    expect(mockPush).toHaveBeenCalledWith('/v/new');
    await view.cleanup();
  });

  it('folds ended groups into one Past groups row', async () => {
    mockedApi.listLiveMatches.mockResolvedValue({ live: [listItem()] });
    mockedApi.getPastGroupsSummary.mockResolvedValue({ endedCount: 1, wonCount: 1 });
    const view = renderWithClient(<MatchesListScreen />);

    expect(await screen.findByText('1 ended · you won 1')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('matches-past'));
    expect(mockNavigate).toHaveBeenCalledWith('/matches/past');
    await view.cleanup();
  });

  it('teaches the loop when there is nothing live', async () => {
    mockedApi.listLiveMatches.mockResolvedValue({ live: [] });
    const view = renderWithClient(<MatchesListScreen />);

    expect(await screen.findByText('Challenge your friends.')).toBeOnTheScreen();
    expect(screen.getByTestId('matches-verify-clip')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('matches-empty-create'));
    expect(mockNavigate).toHaveBeenCalledWith('/matches/create');
    await view.cleanup();
  });

  it('offers one Try again when the list does not load', async () => {
    mockedApi.listLiveMatches.mockRejectedValueOnce(new Error('offline'));
    const view = renderWithClient(<MatchesListScreen />);

    expect(await screen.findByText('Your groups didn’t load.')).toBeOnTheScreen();
    mockedApi.listLiveMatches.mockResolvedValue({ live: [] });
    fireEvent.press(screen.getByTestId('matches-retry'));
    expect(await screen.findByTestId('matches-empty')).toBeOnTheScreen();
    await view.cleanup();
  });

  it('paints cached live groups without a skeleton', () => {
    mockedApi.listLiveMatches.mockReturnValue(new Promise(() => undefined));
    const view = renderWithSeed((client) => {
      client.setQueryData(LIVE_GROUPS_QUERY_KEY, [listItem()]);
    });

    expect(screen.getByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.queryByTestId('matches-list-loading')).toBeNull();
    view.cleanup();
  });

  it('keeps cached groups on screen when a refresh fails', async () => {
    mockedApi.listLiveMatches.mockRejectedValue(new Error('offline'));
    const view = renderWithSeed((client) => {
      client.setQueryData(LIVE_GROUPS_QUERY_KEY, [listItem()]);
      client.setQueryData(PAST_GROUPS_SUMMARY_QUERY_KEY, { endedCount: 0, wonCount: 0 });
    });

    expect(await screen.findByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.queryByText('Your groups didn’t load.')).toBeNull();
    view.cleanup();
  });

  it('keeps live groups when the past summary fails', async () => {
    mockedApi.listLiveMatches.mockResolvedValue({ live: [listItem()] });
    mockedApi.getPastGroupsSummary.mockRejectedValue(new Error('offline'));
    const view = renderWithClient(<MatchesListScreen />);

    expect(await screen.findByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.queryByTestId('matches-past')).toBeNull();
    expect(screen.queryByText('Your groups didn’t load.')).toBeNull();
    await view.cleanup();
  });
});
