export const MATCH_INVITE_TOKEN_BYTES = 16;

/** Rows a listed contest carries, enough to show the race on a card. */
export const MATCH_LIST_ROSTER_SIZE = 3;

/** `MatchAttempt.clientAttemptId` column length. */
export const CLIENT_ATTEMPT_ID_MAX = 128;

const MATCH_SCOPED_CLIENT_ATTEMPT_MARK = ':match:';

/** One habit set → many contests: keep the base id, scope it per match, fit the column. */
export function matchScopedClientAttemptId(base: string, matchId: string): string {
  const raw = `${base}${MATCH_SCOPED_CLIENT_ATTEMPT_MARK}${matchId}`;
  return raw.length <= CLIENT_ATTEMPT_ID_MAX ? raw : raw.slice(0, CLIENT_ATTEMPT_ID_MAX);
}

/**
 * History grouping key for one physical set. A copy written onto another
 * group uses `matchScopedClientAttemptId`; the original keeps its own id.
 * Truncation at the column limit is handled so a long id still collapses.
 */
export function contestSetDedupeKey(clientAttemptId: string, matchId: string): string {
  if (!isCreditedContestCopy(clientAttemptId, matchId)) {
    return clientAttemptId;
  }

  const markerIndex = clientAttemptId.lastIndexOf(MATCH_SCOPED_CLIENT_ATTEMPT_MARK);
  if (markerIndex >= 0) {
    return clientAttemptId.slice(0, markerIndex);
  }

  return clientAttemptId;
}

function isCreditedContestCopy(clientAttemptId: string, matchId: string): boolean {
  const suffix = `${MATCH_SCOPED_CLIENT_ATTEMPT_MARK}${matchId}`;
  if (clientAttemptId.endsWith(suffix)) {
    return true;
  }

  if (clientAttemptId.length !== CLIENT_ATTEMPT_ID_MAX) {
    return false;
  }

  const markerIndex = clientAttemptId.lastIndexOf(MATCH_SCOPED_CLIENT_ATTEMPT_MARK);
  if (markerIndex >= 0) {
    const truncatedMatchId = clientAttemptId.slice(
      markerIndex + MATCH_SCOPED_CLIENT_ATTEMPT_MARK.length,
    );
    return truncatedMatchId.length > 0 && matchId.startsWith(truncatedMatchId);
  }

  for (let length = 1; length < suffix.length; length += 1) {
    if (clientAttemptId.endsWith(suffix.slice(0, length))) {
      return true;
    }
  }

  return false;
}

/**
 * Device-activity external ids written from a contest set. Walk contests already
 * score the MatchAttempt, so tracked-walk reads must skip these rows or the
 * same minutes land on the board twice.
 */
export const MATCH_ATTEMPT_ACTIVITY_EXTERNAL_PREFIX = 'match-attempt:';

export function matchAttemptActivityExternalId(attemptId: string): string {
  return `${MATCH_ATTEMPT_ACTIVITY_EXTERNAL_PREFIX}${attemptId}`;
}

/**
 * Contest-attempt mirrors must stay out of practice and walk reads. Prisma
 * `NOT startsWith` also drops a null `externalId`, because SQL treats
 * `NOT (NULL LIKE …)` as unknown — so keep those rows explicitly.
 */
export function withoutMatchAttemptActivityMirror() {
  return {
    OR: [
      { externalId: null },
      {
        NOT: {
          externalId: { startsWith: MATCH_ATTEMPT_ACTIVITY_EXTERNAL_PREFIX },
        },
      },
    ],
  };
}
