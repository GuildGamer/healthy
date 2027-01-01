import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { apiClient } from '@/lib/api';
import { PastGroupsScreen } from './PastGroupsScreen';
import { listItem, renderWithClient } from './testing/match-fixtures';

jest.mock('@/lib/api', () => ({
  API_BASE_URL: 'http://localhost:3000',
  apiClient: { listMyMatches: jest.fn() },
  apiQuery: {},
}));

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
  router: { canDismiss: () => false, dismiss: jest.fn(), replace: jest.fn() },
}));

const mockedApi = apiClient as unknown as { listMyMatches: jest.Mock };

const testSafeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const endedGroup = listItem({
  id: 'past-1',
  status: 'completed',
  endsAt: '2026-10-19T18:00:00.000Z',
});

const mineWithEnded = { live: [], ended: [endedGroup] };

function renderWithSeed(seed: (client: QueryClient) => void) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  seed(client);
  const view = render(
    <SafeAreaProvider initialMetrics={testSafeAreaMetrics}>
      <QueryClientProvider client={client}>
        <PastGroupsScreen />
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

describe('PastGroupsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loader while ended groups are still loading', async () => {
    mockedApi.listMyMatches.mockReturnValue(new Promise(() => undefined));
    const view = renderWithClient(<PastGroupsScreen />);

    expect(await screen.findByTestId('matches-past-loading')).toBeOnTheScreen();
    expect(screen.queryByTestId('matches-past-screen')).toBeNull();
    view.unmount();
  });

  it('lists an ended group once the list arrives', async () => {
    mockedApi.listMyMatches.mockResolvedValue(mineWithEnded);
    const view = renderWithClient(<PastGroupsScreen />);

    expect(await screen.findByTestId('past-match-past-1')).toBeOnTheScreen();
    expect(screen.getByText('You, Ada, Tunde')).toBeOnTheScreen();
    expect(screen.queryByTestId('matches-past-loading')).toBeNull();
    await view.cleanup();
  });

  it('paints cached ended groups without a loader', () => {
    mockedApi.listMyMatches.mockReturnValue(new Promise(() => undefined));
    const view = renderWithSeed((client) => {
      client.setQueryData(['matches', 'mine'], mineWithEnded);
    });

    expect(screen.getByTestId('past-match-past-1')).toBeOnTheScreen();
    expect(screen.queryByTestId('matches-past-loading')).toBeNull();
    view.cleanup();
  });
});
