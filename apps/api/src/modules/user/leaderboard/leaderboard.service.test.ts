import { describe, expect, it, vi } from 'vitest';
import { LeaderboardService } from './leaderboard.service.js';

const viewer = { id: 'viewer', email: 'viewer@example.com' };

function createPrisma() {
  return {
    pointLedgerEntry: {
      groupBy: vi.fn().mockResolvedValue([]),
      aggregate: vi.fn().mockResolvedValue({ _sum: { delta: 0 } }),
    },
    userProfile: {
      findUnique: vi.fn().mockResolvedValue({ showOnLeaderboard: true }),
      findMany: vi.fn().mockResolvedValue([]),
    },
  };
}

describe('LeaderboardService top totals cache', () => {
  it('reuses the top-N totals inside the TTL window', async () => {
    const prisma = createPrisma();
    const leaderboard = new LeaderboardService(prisma as never);

    await leaderboard.list(viewer, { period: 'week' });
    await leaderboard.list(viewer, { period: 'week' });

    expect(prisma.pointLedgerEntry.groupBy).toHaveBeenCalledTimes(1);
  });

  it('reads totals again after the cache is cleared', async () => {
    const prisma = createPrisma();
    const leaderboard = new LeaderboardService(prisma as never);

    await leaderboard.list(viewer, { period: 'week' });
    leaderboard.clearCachedTopTotals();
    await leaderboard.list(viewer, { period: 'week' });

    expect(prisma.pointLedgerEntry.groupBy).toHaveBeenCalledTimes(2);
  });
});
