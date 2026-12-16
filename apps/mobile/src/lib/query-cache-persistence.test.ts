import { QueryClient } from '@tanstack/react-query';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { HOME_BOOTSTRAP_QUERY_KEY } from './home-bootstrap';
import { queryCachePersistOptions } from './query-cache-persistence';

let mockStoredCache: string | null = null;

jest.mock('./api', () => ({ apiClient: {} }));

jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  File: jest.fn().mockImplementation(() => ({
    get exists() {
      return mockStoredCache !== null;
    },
    text: async () => mockStoredCache,
  })),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

function persistedQuery(queryKey: readonly string[], dataUpdatedAt: number) {
  return {
    queryKey,
    queryHash: JSON.stringify(queryKey),
    state: { data: {}, dataUpdatedAt, status: 'success' },
  };
}

function storedClient(queries: ReturnType<typeof persistedQuery>[]): string {
  return JSON.stringify({
    timestamp: Date.now(),
    buster: '1',
    clientState: { mutations: [], queries },
  });
}

describe('query cache persistence', () => {
  it('restores today’s queries and drops ones saved on an earlier day', async () => {
    const now = Date.now();
    mockStoredCache = storedClient([
      persistedQuery(['home', 'bootstrap'], now),
      persistedQuery(['leaderboard'], now - 2 * DAY_MS),
    ]);

    const restored = (await queryCachePersistOptions.persister.restoreClient()) as PersistedClient;

    expect(restored.clientState.queries.map((query) => query.queryKey)).toEqual([
      ['home', 'bootstrap'],
    ]);
  });

  it('saves only the queries the next cold start paints', () => {
    const client = new QueryClient();
    client.setQueryData(HOME_BOOTSTRAP_QUERY_KEY, { me: { id: 'u1' } });
    client.setQueryData(['matches', 'detail', 'm1'], { id: 'm1' });
    const shouldPersist = queryCachePersistOptions.dehydrateOptions?.shouldDehydrateQuery;

    const persistedKeys = client
      .getQueryCache()
      .getAll()
      .filter((query) => shouldPersist?.(query))
      .map((query) => query.queryKey);

    expect(persistedKeys).toEqual([HOME_BOOTSTRAP_QUERY_KEY]);
    client.clear();
  });
});
