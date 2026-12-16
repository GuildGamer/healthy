import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { HOME_BOOTSTRAP_QUERY_KEY } from './home-bootstrap';
import { clearPersistedQueryCache } from './query-cache-persistence';
import { useQueryCacheOwnerGuard } from './use-query-cache-owner-guard';

type MockSession = { data: { user: { id: string } } | null; isPending: boolean };
let mockSession: MockSession = { data: null, isPending: false };

jest.mock('./api', () => ({ apiClient: {} }));

jest.mock('./auth-client', () => ({
  useSession: () => mockSession,
}));

jest.mock('./query-cache-persistence', () => ({
  clearPersistedQueryCache: jest.fn(async () => undefined),
}));

const mockedClearPersisted = jest.mocked(clearPersistedQueryCache);

function signedIn(userId: string): MockSession {
  return { data: { user: { id: userId } }, isPending: false };
}

function cacheOwnedBy(userId: string): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.setQueryData(HOME_BOOTSTRAP_QUERY_KEY, { me: { id: userId } });
  client.setQueryData(['notifications'], { unreadCount: 3 });
  return client;
}

function runGuard(client: QueryClient) {
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return renderHook(() => useQueryCacheOwnerGuard(), { wrapper });
}

describe('useQueryCacheOwnerGuard', () => {
  beforeEach(() => {
    mockedClearPersisted.mockClear();
  });

  it('keeps the cache for the person it belongs to', () => {
    mockSession = signedIn('u1');
    const client = cacheOwnedBy('u1');

    runGuard(client);

    expect(client.getQueryData(['notifications'])).toEqual({ unreadCount: 3 });
    expect(mockedClearPersisted).not.toHaveBeenCalled();
  });

  it('drops the cache in memory and on disk once signed out', () => {
    mockSession = { data: null, isPending: false };
    const client = cacheOwnedBy('u1');

    runGuard(client);

    expect(client.getQueryData(HOME_BOOTSTRAP_QUERY_KEY)).toBeUndefined();
    expect(client.getQueryData(['notifications'])).toBeUndefined();
    expect(mockedClearPersisted).toHaveBeenCalledTimes(1);
  });

  it('drops another account’s cache', () => {
    mockSession = signedIn('u2');
    const client = cacheOwnedBy('u1');

    runGuard(client);

    expect(client.getQueryData(HOME_BOOTSTRAP_QUERY_KEY)).toBeUndefined();
    expect(mockedClearPersisted).toHaveBeenCalledTimes(1);
  });

  it('waits while the session is still loading', () => {
    mockSession = { data: null, isPending: true };
    const client = cacheOwnedBy('u1');

    runGuard(client);

    expect(client.getQueryData(HOME_BOOTSTRAP_QUERY_KEY)).toBeDefined();
    expect(mockedClearPersisted).not.toHaveBeenCalled();
  });
});
