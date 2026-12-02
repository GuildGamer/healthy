import { Prisma, type PrismaClient } from '@product/db';
import type { LedgerWindow } from './types/ledger-window.js';
import type { UserTotal } from './types/standing.js';

export type RankedNeighbour = UserTotal & {
  rank: number;
};

type NeighbourRow = {
  userId: string;
  points: number;
  rank: number | bigint;
};

type AheadRow = {
  ahead: number | bigint;
};

/**
 * Shared FROM/WHERE for ledger rankings: same visibility, window, and optional
 * category filters as `LeaderboardService.ledgerWhere`.
 */
function ledgerFromWhere(window: LedgerWindow): Prisma.Sql {
  const categoryJoins = window.category
    ? Prisma.sql`
        INNER JOIN user_challenges uc ON uc.id = ple."userChallengeId"
        INNER JOIN challenges c ON c.id = uc."challengeId"
      `
    : Prisma.empty;

  const filters: Prisma.Sql[] = [
    Prisma.sql`(up.id IS NULL OR up."showOnLeaderboard" = true)`,
  ];

  if (window.start) {
    filters.push(Prisma.sql`ple."createdAt" >= ${window.start}`);
  }
  if (window.end) {
    filters.push(Prisma.sql`ple."createdAt" < ${window.end}`);
  }
  if (window.category) {
    filters.push(Prisma.sql`c.category = ${window.category}::"HealthCategory"`);
  }

  return Prisma.sql`
    FROM point_ledger_entries ple
    LEFT JOIN user_profiles up ON up."userId" = ple."userId"
    ${categoryJoins}
    WHERE ${Prisma.join(filters, ' AND ')}
  `;
}

/**
 * Caller's dense row-number rank plus the two people either side. Order matches
 * the top page: points desc, userId asc. Empty when the caller is not scored
 * on the visible board.
 */
export async function neighbourhoodAround(
  prisma: PrismaClient,
  userId: string,
  window: LedgerWindow,
  neighboursEachSide: number,
): Promise<RankedNeighbour[]> {
  const fromWhere = ledgerFromWhere(window);

  const rows = await prisma.$queryRaw<NeighbourRow[]>`
    WITH totals AS (
      SELECT
        ple."userId" AS "userId",
        SUM(ple.delta)::int AS points
      ${fromWhere}
      GROUP BY ple."userId"
    ),
    ranked AS (
      SELECT
        "userId",
        points,
        ROW_NUMBER() OVER (ORDER BY points DESC, "userId" ASC) AS rank
      FROM totals
    )
    SELECT neighbour."userId", neighbour.points, neighbour.rank
    FROM ranked neighbour
    INNER JOIN ranked caller ON caller."userId" = ${userId}
    WHERE neighbour.rank BETWEEN
      GREATEST(1::bigint, caller.rank - ${neighboursEachSide})
      AND caller.rank + ${neighboursEachSide}
    ORDER BY neighbour.rank ASC
  `;

  return rows.map((row) => ({
    userId: row.userId,
    points: row.points,
    rank: Number(row.rank),
  }));
}

/**
 * Competition rank: one plus the count of other visible users whose sum is
 * strictly greater. Ties share a place (unlike ROW_NUMBER on the page).
 */
export async function countStrictlyAhead(
  prisma: PrismaClient,
  userId: string,
  points: number,
  window: LedgerWindow,
): Promise<number> {
  const fromWhere = ledgerFromWhere(window);

  const rows = await prisma.$queryRaw<AheadRow[]>`
    WITH totals AS (
      SELECT
        ple."userId" AS "userId",
        SUM(ple.delta)::int AS points
      ${fromWhere}
      GROUP BY ple."userId"
    )
    SELECT COUNT(*)::int AS ahead
    FROM totals
    WHERE "userId" <> ${userId}
      AND points > ${points}
  `;

  return Number(rows[0]?.ahead ?? 0);
}
