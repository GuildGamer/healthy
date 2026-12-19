import { Inject, Injectable } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { rankingWindow, startOfUtcDay, weekStartKey } from '../../../shared/utils/week.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  LEADERBOARD_SIZE,
  LEADERBOARD_TOP_TOTALS_TTL_MS,
  NEIGHBOURS_EACH_SIDE,
  NO_STANDING,
} from './constants/leaderboard.js';
import type { LeaderboardEntryDto, ListLeaderboardDto, ListLeaderboardQuery } from './dto/index.js';
import { countStrictlyAhead, neighbourhoodAround } from './leaderboard-ranking.js';
import type { CurrentUserStanding, UserTotal } from './types/standing.js';
import type { LedgerWindow } from './types/ledger-window.js';
import { publicNameFor } from './pseudonym.js';

type CachedTopTotals = {
  expiresAtMs: number;
  totals: UserTotal[];
};

@Injectable()
export class LeaderboardService {
  private readonly topTotalsCache = new Map<string, CachedTopTotals>();

  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  clearCachedTopTotals(): void {
    this.topTotalsCache.clear();
  }

  async listWeekly(currentUser: AuthenticatedUser | null | undefined): Promise<ListLeaderboardDto> {
    return this.list(currentUser, { period: 'week' });
  }

  async list(
    currentUser: AuthenticatedUser | null | undefined,
    query: ListLeaderboardQuery = {},
    now: Date = new Date(),
  ): Promise<ListLeaderboardDto> {
    const user = requireUser(currentUser);
    const period = query.period ?? 'week';
    const { start, periodStart } = rankingWindow(period, now);
    const window: LedgerWindow = { start, end: null, category: query.category };
    const where = this.ledgerWhere(window);

    const topTotals = await this.cachedTopTotals(
      where,
      period,
      query.category,
      start,
    );
    const entries = await this.toEntries(topTotals, 0, user.id);

    const currentUserPoints = await this.pointsFor(user.id, window);
    const currentUserVisible = await this.isVisibleOnLeaderboard(user.id);
    const standing = currentUserVisible
      ? await this.standingFor(user.id, currentUserPoints, window)
      : NO_STANDING;
    const currentUserRankAtDayStart =
      standing.rank === null ? null : await this.rankAtDayStart(user.id, window, now);

    return {
      weekStart: weekStartKey(now),
      period,
      periodStart,
      entries,
      currentUserRank: standing.rank,
      currentUserRankAtDayStart,
      currentUserPoints,
      currentUserVisible,
      aroundCurrentUser: standing.around,
    };
  }

  /**
   * The caller's place and the people either side of it. Rank order matches
   * `entries` (points desc, userId asc) without loading every scoring user.
   */
  private async standingFor(
    userId: string,
    points: number,
    window: LedgerWindow,
  ): Promise<CurrentUserStanding> {
    if (points === 0) {
      return NO_STANDING;
    }

    const neighbours = await neighbourhoodAround(
      this.prisma,
      userId,
      window,
      NEIGHBOURS_EACH_SIDE,
    );
    const caller = neighbours.find((row) => row.userId === userId);
    if (!caller) {
      return NO_STANDING;
    }

    const displayNames = await this.displayNamesFor(neighbours.map((row) => row.userId));

    return {
      rank: caller.rank,
      around: neighbours.map((row) => ({
        rank: row.rank,
        displayName: publicNameFor(row.userId, displayNames.get(row.userId)),
        points: row.points,
        isCurrentUser: row.userId === userId,
      })),
    };
  }

  private async toEntries(
    totals: readonly UserTotal[],
    firstIndex: number,
    currentUserId: string,
  ): Promise<LeaderboardEntryDto[]> {
    const displayNames = await this.displayNamesFor(totals.map((total) => total.userId));

    return totals.map((total, offset) => ({
      rank: firstIndex + offset + 1,
      displayName: publicNameFor(total.userId, displayNames.get(total.userId)),
      points: total.points,
      isCurrentUser: total.userId === currentUserId,
    }));
  }

  /**
   * The same ranking with today's points left out. The day is the UTC one
   * the windows are cut on, so on the day a window opens there is nothing
   * earlier to compare against.
   */
  private async rankAtDayStart(
    userId: string,
    window: LedgerWindow,
    now: Date,
  ): Promise<number | null> {
    const dayStart = startOfUtcDay(now);
    if (window.start && dayStart.getTime() <= window.start.getTime()) {
      return null;
    }

    const earlierWindow: LedgerWindow = { ...window, end: dayStart };
    const pointsThen = await this.pointsFor(userId, earlierWindow);
    return this.rankFor(userId, pointsThen, earlierWindow);
  }

  private async isVisibleOnLeaderboard(userId: string): Promise<boolean> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { showOnLeaderboard: true },
    });

    // No profile yet → treated as visible (matches ledger OR profile-is-null).
    return profile?.showOnLeaderboard ?? true;
  }

  private visibleOnLeaderboard(): Prisma.PointLedgerEntryWhereInput {
    return {
      OR: [{ user: { profile: { is: null } } }, { user: { profile: { showOnLeaderboard: true } } }],
    };
  }

  private ledgerWhere(window: LedgerWindow): Prisma.PointLedgerEntryWhereInput {
    return {
      ...this.windowFilter(window),
      ...this.visibleOnLeaderboard(),
    };
  }

  private windowFilter(window: LedgerWindow): Prisma.PointLedgerEntryWhereInput {
    const createdAt: Prisma.DateTimeFilter = {
      ...(window.start ? { gte: window.start } : {}),
      ...(window.end ? { lt: window.end } : {}),
    };

    return {
      ...(window.start || window.end ? { createdAt } : {}),
      ...(window.category
        ? {
            userChallenge: {
              is: {
                challenge: { category: window.category },
              },
            },
          }
        : {}),
    };
  }

  private async cachedTopTotals(
    where: Prisma.PointLedgerEntryWhereInput,
    period: ListLeaderboardQuery['period'] | 'week',
    category: ListLeaderboardQuery['category'],
    start: Date | null,
  ): Promise<UserTotal[]> {
    const cacheKey = `${period ?? 'week'}:${category ?? ''}:${start?.toISOString() ?? 'all'}`;
    const cached = this.topTotalsCache.get(cacheKey);
    const nowMs = Date.now();
    if (cached && cached.expiresAtMs > nowMs) {
      return cached.totals;
    }

    const totals = await this.totals(where, LEADERBOARD_SIZE);
    this.topTotalsCache.set(cacheKey, {
      expiresAtMs: nowMs + LEADERBOARD_TOP_TOTALS_TTL_MS,
      totals,
    });
    return totals;
  }

  /** Top of the board only — capped so the page stays a small payload. */
  private async totals(
    where: Prisma.PointLedgerEntryWhereInput,
    take: number,
  ): Promise<UserTotal[]> {
    const grouped = await this.prisma.pointLedgerEntry.groupBy({
      by: ['userId'],
      where,
      _sum: { delta: true },
      // userId breaks ties so equal scores keep a stable order between reads.
      orderBy: [{ _sum: { delta: 'desc' } }, { userId: 'asc' }],
      take,
    });

    return grouped.map((row) => ({
      userId: row.userId,
      points: row._sum.delta ?? 0,
    }));
  }

  private async displayNamesFor(userIds: string[]): Promise<Map<string, string | null>> {
    if (userIds.length === 0) {
      return new Map();
    }

    const profiles = await this.prisma.userProfile.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, displayName: true },
    });

    return new Map(profiles.map((profile) => [profile.userId, profile.displayName]));
  }

  private async pointsFor(userId: string, window: LedgerWindow): Promise<number> {
    const total = await this.prisma.pointLedgerEntry.aggregate({
      where: { userId, ...this.windowFilter(window) },
      _sum: { delta: true },
    });

    return total._sum.delta ?? 0;
  }

  /** Competition rank via a count of users with a strictly greater sum. */
  private async rankFor(
    userId: string,
    points: number,
    window: LedgerWindow,
  ): Promise<number | null> {
    if (points === 0) {
      return null;
    }

    const ahead = await countStrictlyAhead(this.prisma, userId, points, window);
    return ahead + 1;
  }
}
