import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { hashKey, type Query, type QueryKey } from '@tanstack/react-query';
import type {
  PersistedClient,
  PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client';
import { File, Paths } from 'expo-file-system';
import {
  HOME_BOOTSTRAP_QUERY_KEY,
  LIVE_GROUPS_QUERY_KEY,
  PAST_GROUPS_SUMMARY_QUERY_KEY,
} from '@/lib/home-bootstrap';

/** Bump when a persisted query's shape changes so old blobs are dropped. */
const QUERY_CACHE_VERSION = '2';
const QUERY_CACHE_STORAGE_KEY = 'beatset-query-cache';
const QUERY_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * What the next cold start paints before the network answers: Today and the
 * header around it. Everything else refetches as it always has.
 */
const PERSISTED_QUERY_KEYS: readonly QueryKey[] = [
  HOME_BOOTSTRAP_QUERY_KEY,
  ['notifications'],
  ['leaderboard'],
  ['tips'],
  ['challenges', 'catalog'],
  LIVE_GROUPS_QUERY_KEY,
  PAST_GROUPS_SUMMARY_QUERY_KEY,
];
const persistedKeyHashes = new Set(PERSISTED_QUERY_KEYS.map((key) => hashKey(key)));
const ACCOUNT_SCOPED_GROUP_HASHES = new Set(
  [LIVE_GROUPS_QUERY_KEY, PAST_GROUPS_SUMMARY_QUERY_KEY].map((key) => hashKey(key)),
);
const HOME_BOOTSTRAP_HASH = hashKey(HOME_BOOTSTRAP_QUERY_KEY);

function cacheFile(key: string): File {
  // The cache directory: the OS may purge it, which only costs one instant paint.
  return new File(Paths.cache, `${key}.json`);
}

/** `AsyncStorage`-shaped storage on a file, using a module already in the binary. */
const fileStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      const file = cacheFile(key);
      return file.exists ? await file.text() : null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    const file = cacheFile(key);
    if (!file.exists) {
      file.create({ intermediates: true });
    }
    file.write(value);
  },
  async removeItem(key: string): Promise<void> {
    try {
      const file = cacheFile(key);
      if (file.exists) {
        file.delete();
      }
    } catch {
      // Already gone.
    }
  },
};

function isSameLocalDay(timestamp: number, now: Date): boolean {
  return new Date(timestamp).toDateString() === now.toDateString();
}

/** Yesterday's deck would show finished cards that are open again today. */
function withoutPreviousDays(client: PersistedClient): PersistedClient {
  const now = new Date();
  return {
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.filter((query) =>
        isSameLocalDay(query.state.dataUpdatedAt, now),
      ),
    },
  };
}

/**
 * Groups paint with Today only when the saved bootstrap is still there.
 * That bootstrap is how the app knows whose cache this is.
 */
function withoutOrphanedGroups(client: PersistedClient): PersistedClient {
  const hasBootstrap = client.clientState.queries.some(
    (query) => query.queryHash === HOME_BOOTSTRAP_HASH,
  );
  if (hasBootstrap) {
    return client;
  }

  return {
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.filter(
        (query) => !ACCOUNT_SCOPED_GROUP_HASHES.has(query.queryHash),
      ),
    },
  };
}

function emptyPersistedClient(): PersistedClient {
  return {
    timestamp: Date.now(),
    buster: QUERY_CACHE_VERSION,
    clientState: { mutations: [], queries: [] },
  };
}

function restorePersistedClient(cached: string): PersistedClient {
  try {
    return withoutOrphanedGroups(withoutPreviousDays(JSON.parse(cached) as PersistedClient));
  } catch {
    // A truncated cache file must not kill the process on the next cold start.
    return emptyPersistedClient();
  }
}

const queryCachePersister = createAsyncStoragePersister({
  storage: fileStorage,
  key: QUERY_CACHE_STORAGE_KEY,
  deserialize: restorePersistedClient,
});

function shouldPersistQuery(query: Query): boolean {
  return query.state.status === 'success' && persistedKeyHashes.has(query.queryHash);
}

export const queryCachePersistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: queryCachePersister,
  maxAge: QUERY_CACHE_MAX_AGE_MS,
  buster: QUERY_CACHE_VERSION,
  dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
};

export async function clearPersistedQueryCache(): Promise<void> {
  await queryCachePersister.removeClient();
}
