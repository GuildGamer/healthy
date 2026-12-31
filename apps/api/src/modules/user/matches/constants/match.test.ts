import { describe, expect, it } from 'vitest';
import {
  CLIENT_ATTEMPT_ID_MAX,
  contestSetDedupeKey,
  matchScopedClientAttemptId,
} from './match.js';

describe('matchScopedClientAttemptId', () => {
  it('keeps the base id and scopes it to the match', () => {
    expect(matchScopedClientAttemptId('set-1', 'm2')).toBe('set-1:match:m2');
  });

  it('fits the column when the scoped id is too long', () => {
    const base = 'x'.repeat(120);
    const scoped = matchScopedClientAttemptId(base, 'match-id-long-enough');

    expect(scoped).toHaveLength(CLIENT_ATTEMPT_ID_MAX);
    expect(scoped.startsWith(base.slice(0, 120))).toBe(true);
  });
});

describe('contestSetDedupeKey', () => {
  it('groups a copy with the original set id', () => {
    expect(contestSetDedupeKey('set-1', 'm1')).toBe('set-1');
    expect(contestSetDedupeKey('set-1:match:m2', 'm2')).toBe('set-1');
  });

  it('recovers the base from a truncated copy', () => {
    const base = 'y'.repeat(110);
    const matchId = 'abcdefghijklmnop';
    const scoped = matchScopedClientAttemptId(base, matchId);

    expect(scoped.length).toBe(CLIENT_ATTEMPT_ID_MAX);
    expect(contestSetDedupeKey(scoped, matchId)).toBe(base);
  });
});
