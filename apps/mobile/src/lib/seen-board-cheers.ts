import type { MatchReactionReceived } from '@product/contract/match-board';
import * as SecureStore from 'expo-secure-store';
import { boardCheerSeenKey } from '@/components/matches/board-cheer-seen';

const STORAGE_PREFIX = 'match_board_cheer_seen_';

function storageKey(matchId: string, dayKey: string): string {
  return `${STORAGE_PREFIX}${matchId}_${dayKey}`;
}

function parseStored(raw: string | null): Set<string> {
  if (!raw) {
    return new Set();
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export async function loadSeenBoardCheerKeys(
  matchId: string,
  dayKey: string,
): Promise<Set<string>> {
  try {
    return parseStored(await SecureStore.getItemAsync(storageKey(matchId, dayKey)));
  } catch {
    return new Set();
  }
}

export async function markBoardCheersSeen(
  matchId: string,
  dayKey: string,
  cheers: readonly MatchReactionReceived[],
): Promise<void> {
  if (cheers.length === 0) {
    return;
  }

  const existing = await loadSeenBoardCheerKeys(matchId, dayKey);
  for (const cheer of cheers) {
    existing.add(boardCheerSeenKey(matchId, dayKey, cheer));
  }

  await SecureStore.setItemAsync(storageKey(matchId, dayKey), JSON.stringify([...existing]));
}