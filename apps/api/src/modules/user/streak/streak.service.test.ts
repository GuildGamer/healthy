import { describe, expect, it, vi } from 'vitest';
import { StreakService } from './streak.service.js';
import type { StreakAdvance } from './types/streak.js';

const TIME_ZONE = 'Africa/Lagos';

type RecoveryRow = { id: string; userId: string; weekKey: string; slot: number; usedDayKey: string };

/** Just enough of the three tables to run a member's weeks through the service. */
function createStore() {
  const profile = {
    currentStreakDays: 0,
    bestStreakDays: 0,
    lastActiveDayKey: null as string | null,
    currentStreakWeeks: 0,
    bestStreakWeeks: 0,
    streakWeekKey: null as string | null,
    timeZone: TIME_ZONE,
  };
  const days = new Set<string>();
  let recoveries: RecoveryRow[] = [];

  const client = {
    userProfile: {
      upsert: vi.fn(async () => ({ ...profile })),
      update: vi.fn(async ({ data }: { data: Partial<typeof profile> }) =>
        Object.assign(profile, data),
      ),
    },
    userActiveDay: {
      createMany: vi.fn(async ({ data }: { data: { dayKey: string }[] }) => {
        const fresh = data.filter((row) => !days.has(row.dayKey));
        fresh.forEach((row) => days.add(row.dayKey));
        return { count: fresh.length };
      }),
      findMany: vi.fn(async () => [...days].map((dayKey) => ({ dayKey }))),
      count: vi.fn(async () => days.size),
    },
    streakRecovery: {
      findMany: vi.fn(async () => [...recoveries].sort((a, b) => a.slot - b.slot)),
      createMany: vi.fn(async ({ data }: { data: Omit<RecoveryRow, 'id'>[] }) => {
        recoveries.push(...data.map((row) => ({ ...row, id: `${row.weekKey}:${row.slot}` })));
        return { count: data.length };
      }),
      deleteMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) => {
        recoveries = recoveries.filter((row) => !where.id.in.includes(row.id));
        return { count: 0 };
      }),
    },
  };

  return { client, profile, recoveries: () => recoveries };
}

async function move(store: ReturnType<typeof createStore>, ...dayKeys: string[]) {
  const service = new StreakService(store.client as never);
  const advances: StreakAdvance[] = [];
  for (const dayKey of dayKeys) {
    advances.push(
      await service.recordActiveDay('u1', undefined, new Date(`${dayKey}T09:00:00.000Z`)),
    );
  }
  return advances[advances.length - 1]!;
}

const WEEK_1 = ['2027-01-04', '2027-01-06', '2027-01-08'];
const WEEK_2 = ['2027-01-12', '2027-01-14', '2027-01-16'];

describe('StreakService.recordActiveDay', () => {
  it('grows the run on the third day of a week, and only then', async () => {
    const store = createStore();
    expect((await move(store, ...WEEK_1.slice(0, 2))).weekCompleted).toBe(false);
    expect(store.profile.currentStreakWeeks).toBe(0);

    expect(await move(store, WEEK_1[2]!)).toMatchObject({
      currentStreakWeeks: 1,
      weekCompleted: true,
      activeDayCount: 3,
      dayKey: '2027-01-08',
    });
    expect((await move(store, '2027-01-09')).weekCompleted).toBe(false);
    expect(store.profile.currentStreakWeeks).toBe(1);
  });

  it('writes nothing when the day already counted, so retries are free', async () => {
    const store = createStore();
    await move(store, ...WEEK_1);
    store.client.userProfile.update.mockClear();

    const advance = await move(store, WEEK_1[2]!);

    expect(advance).toMatchObject({ advanced: false, weekCompleted: false, activeDayCount: 3 });
    expect(store.client.userProfile.update).not.toHaveBeenCalled();
  });

  it('uses one recovery on the first activity after a week one day short', async () => {
    const store = createStore();
    await move(store, ...WEEK_1, ...WEEK_2.slice(0, 2), '2027-01-19');

    expect(store.recoveries()).toEqual([
      expect.objectContaining({ weekKey: '2027-01-11', slot: 0, usedDayKey: '2027-01-19' }),
    ]);
    expect(store.profile).toMatchObject({ currentStreakWeeks: 1, streakWeekKey: '2027-01-11' });

    await move(store, '2027-01-20', '2027-01-21');
    expect(store.profile.currentStreakWeeks).toBe(2);
    expect(store.recoveries()).toHaveLength(1);
  });

  it('uses both for a week two days short, then has none for the next', async () => {
    const store = createStore();
    await move(store, ...WEEK_1, '2027-01-12', '2027-01-18');
    expect(store.recoveries()).toHaveLength(2);
    expect(store.profile.currentStreakWeeks).toBe(1);

    await move(store, '2027-01-19', '2027-01-25', '2027-01-26', '2027-01-27');
    expect(store.recoveries()).toHaveLength(2);
    expect(store.profile).toMatchObject({ currentStreakWeeks: 1, bestStreakWeeks: 1 });
  });

  it('does not save a week nobody moved in', async () => {
    const store = createStore();
    await move(store, ...WEEK_1, '2027-01-18', '2027-01-19', '2027-01-20');
    expect(store.recoveries()).toHaveLength(0);
    expect(store.profile.currentStreakWeeks).toBe(1);
  });

  it('gives a recovery back when the missing set uploads late', async () => {
    const store = createStore();
    await move(store, ...WEEK_1, ...WEEK_2.slice(0, 2), '2027-01-18');
    expect(store.recoveries()).toHaveLength(1);

    await move(store, '2027-01-17');
    expect(store.recoveries()).toHaveLength(0);
    expect(store.profile.currentStreakWeeks).toBe(2);
  });

  it('keeps counting days in a row for older app builds', async () => {
    const store = createStore();
    const advance = await move(store, '2027-01-04', '2027-01-05', '2027-01-06');
    expect(advance.currentStreakDays).toBe(3);
    expect(store.profile).toMatchObject({ bestStreakDays: 3, lastActiveDayKey: '2027-01-06' });
  });

  it('writes through the transaction it is handed', async () => {
    const outside = createStore();
    const tx = createStore();
    await new StreakService(outside.client as never).recordActiveDay('u1', tx.client as never);
    expect(tx.client.userProfile.update).toHaveBeenCalled();
    expect(outside.client.userProfile.upsert).not.toHaveBeenCalled();
  });
});

describe('StreakService.announceMilestone', () => {
  function advance(overrides: Partial<StreakAdvance>): StreakAdvance {
    return {
      currentStreakDays: 1,
      currentStreakWeeks: 4,
      activeDayCount: 12,
      weekCompleted: true,
      advanced: true,
      dayKey: '2027-01-08',
      ...overrides,
    };
  }

  function announce(overrides: Partial<StreakAdvance>) {
    const friends = { notifyAcquaintances: vi.fn(async () => undefined) };
    const service = new StreakService(createStore().client as never, friends as never);
    return service.announceMilestone('u1', advance(overrides)).then(() => friends);
  }

  it('nudges acquaintances when a finished week reaches a milestone', async () => {
    const friends = await announce({});
    expect(friends.notifyAcquaintances).toHaveBeenCalledWith({
      actorUserId: 'u1',
      milestoneKey: 'streak_weeks_4',
    });
  });

  it('stays quiet on the other days of that week', async () => {
    const friends = await announce({ weekCompleted: false });
    expect(friends.notifyAcquaintances).not.toHaveBeenCalled();
  });
});
