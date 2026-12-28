import { BADGE_ACTIVE_IDS, BADGE_CATALOGUE } from '@product/contract';
import { describe, expect, it } from 'vitest';
import type {
  CameraSetFact,
  CameraSetHistory,
  DeckDayHistory,
  HeldById,
  LimitedMonthTally,
  MatchSettledHistory,
  StreakHistory,
} from '../types/badge-award.js';
import { awardsForCameraSet, awardsForDeckDay, awardsForMatchSettled, awardsForStreak } from './evaluate.js';
import { crossedLadderLevels } from './ladder.js';

const emptyHeld: HeldById = new Map();

function held(entries: Array<[string, number, number?]>): HeldById {
  return new Map(
    entries.map(([badgeId, level, count]) => [
      badgeId,
      { badgeId, level, count: count ?? 1 },
    ]),
  );
}

function month(overrides: Partial<LimitedMonthTally> = {}): LimitedMonthTally {
  return {
    month: '2026-12',
    setCount: 1,
    playDayCount: 1,
    consecutiveSetDays: 1,
    burpees: 0,
    sitUps: 0,
    plankSeconds: 0,
    walkMeters: 0,
    pushupsOnDay: 0,
    setDaysInMonth: 1,
    daysInMonth: 31,
    contestsFinished: 0,
    ...overrides,
  };
}

function cameraFact(overrides: Partial<CameraSetFact> = {}): CameraSetFact {
  return {
    kind: 'camera_set',
    sourceKind: 'practice_set',
    sourceId: 'log-1',
    metric: 'pushups',
    source: 'in_app_pose',
    count: 10,
    durationSeconds: 20,
    distanceMeters: 0,
    occurredAt: new Date('2026-12-17T12:00:00.000Z'),
    proofClipId: null,
    ...overrides,
  };
}

function cameraHistory(overrides: Partial<CameraSetHistory> = {}): CameraSetHistory {
  return {
    held: emptyHeld,
    timeZone: 'UTC',
    earlySetCount: 0,
    lateSetCount: 0,
    previousBestByMetric: new Map(),
    personalBestMetricsToday: new Set(),
    personalBestDayCount: 0,
    month: month(),
    ...overrides,
  };
}

function ids(awards: { badgeId: string }[]): string[] {
  return awards.map((award) => award.badgeId);
}

describe('ladder crossing', () => {
  it('awards every crossed level from a first-ever gold set', () => {
    expect(crossedLadderLevels([25, 50, 100], 100, 0)).toEqual([1, 2, 3]);
  });

  it('awards nothing when the set just misses bronze', () => {
    expect(crossedLadderLevels([25, 50, 100], 24, 0)).toEqual([]);
  });
});

describe('camera set awards', () => {
  it('awards Push-up power bronze at 40 and gold at 100', () => {
    expect(
      awardsForCameraSet(cameraFact({ count: 40 }), cameraHistory()).find(
        (award) => award.badgeId === 'pushup_power',
      )?.persistLevel,
    ).toBe(1);
    expect(
      awardsForCameraSet(cameraFact({ count: 100 }), cameraHistory()).find(
        (award) => award.badgeId === 'pushup_power',
      ),
    ).toMatchObject({ persistLevel: 3, eventLevels: [1, 2, 3], announceLevel: 3 });
  });

  it('just misses Push-up power bronze at 39', () => {
    expect(ids(awardsForCameraSet(cameraFact({ count: 39 }), cameraHistory()))).not.toContain(
      'pushup_power',
    );
  });

  it('does not upgrade a held gold ladder', () => {
    const awards = awardsForCameraSet(
      cameraFact({ count: 120 }),
      cameraHistory({ held: held([['pushup_power', 3]]) }),
    );
    expect(ids(awards)).not.toContain('pushup_power');
  });

  it('ignores a hand-typed set for strength', () => {
    const awards = awardsForCameraSet(
      cameraFact({ source: 'manual', count: 100 }),
      cameraHistory(),
    );
    expect(ids(awards)).not.toContain('pushup_power');
  });

  it.each([
    ['squats', 'leg_day', 50, 49],
    ['burpees', 'no_breaks', 25, 24],
    ['sit_ups', 'core_memory', 30, 29],
    ['jumping_jacks', 'star_jumper', 150, 149],
    ['mountain_climbers', 'summit', 100, 99],
    ['lunges', 'long_stride', 30, 29],
  ] as const)('awards %s bronze and misses one short', (metric, badgeId, bronze, miss) => {
    expect(
      ids(awardsForCameraSet(cameraFact({ metric, count: bronze }), cameraHistory())),
    ).toContain(badgeId);
    expect(
      ids(awardsForCameraSet(cameraFact({ metric, count: miss }), cameraHistory())),
    ).not.toContain(badgeId);
  });

  it('counts plank seconds and GPS walk metres', () => {
    expect(
      ids(
        awardsForCameraSet(
          cameraFact({ metric: 'plank', count: 0, durationSeconds: 120 }),
          cameraHistory(),
        ),
      ),
    ).toContain('iron_plank');
    expect(
      ids(
        awardsForCameraSet(
          cameraFact({
            metric: 'walk',
            source: 'in_app_gps',
            count: 0,
            distanceMeters: 10_000,
          }),
          cameraHistory(),
        ),
      ),
    ).toContain('long_way_round');
  });

  it('awards Early bird and After dark on the tenth set at that hour, not before', () => {
    expect(ids(awardsForCameraSet(cameraFact(), cameraHistory({ earlySetCount: 9 })))).not.toContain(
      'early_bird',
    );
    expect(ids(awardsForCameraSet(cameraFact(), cameraHistory({ earlySetCount: 10 })))).toContain(
      'early_bird',
    );
    expect(ids(awardsForCameraSet(cameraFact(), cameraHistory({ lateSetCount: 9 })))).not.toContain(
      'after_dark',
    );
    expect(ids(awardsForCameraSet(cameraFact(), cameraHistory({ lateSetCount: 10 })))).toContain(
      'after_dark',
    );
  });

  it('awards Double up when two activities set a personal best today', () => {
    const awards = awardsForCameraSet(
      cameraFact({ count: 40 }),
      cameraHistory({
        previousBestByMetric: new Map([['pushups', 20]]),
        personalBestMetricsToday: new Set(['pushups', 'squats']),
      }),
    );
    expect(ids(awards)).toContain('double_up');
  });

  it('awards Toughest rival on the 20th day a best fell', () => {
    const at = (personalBestDayCount: number) =>
      ids(awardsForCameraSet(cameraFact(), cameraHistory({ personalBestDayCount })));
    expect(at(19)).not.toContain('toughest_rival');
    expect(at(20)).toContain('toughest_rival');
  });

  it('awards December 100 when the day reaches 100 push-ups', () => {
    const awards = awardsForCameraSet(
      cameraFact({ count: 40 }),
      cameraHistory({ month: month({ pushupsOnDay: 100 }) }),
    );
    expect(ids(awards)).toContain('december_100_2026');
  });

  it.each([
    ['2026-10', { burpees: 500 }, 'burpee_october_2026'],
    ['2026-11', { setDaysInMonth: 30, daysInMonth: 30 }, 'no_skip_november_2026'],
    ['2027-01', { setCount: 20 }, 'fresh_start_2027'],
    ['2027-02', { playDayCount: 14 }, 'heart_work_2027'],
    ['2027-03', { walkMeters: 50_000 }, 'march_on_2027'],
    ['2027-04', { sitUps: 1_000 }, 'core_april_2027'],
    ['2027-07', { consecutiveSetDays: 10 }, 'heat_check_2027'],
    ['2027-08', { plankSeconds: 1_800 }, 'plank_august_2027'],
    ['2027-09', { setCount: 25 }, 'back_at_it_2027'],
    ['2027-10', { burpees: 500 }, 'burpee_october_2027'],
    ['2027-11', { setDaysInMonth: 30, daysInMonth: 30 }, 'no_skip_november_2027'],
    ['2027-12', { pushupsOnDay: 100 }, 'december_100_2027'],
  ] as const)('awards limited %s when the month tally lands', (monthKey, tally, badgeId) => {
    const awards = awardsForCameraSet(
      cameraFact(),
      cameraHistory({ month: month({ month: monthKey, ...tally }) }),
    );
    expect(ids(awards)).toContain(badgeId);
  });
});

describe('match settled awards', () => {
  function settle(overrides: Partial<MatchSettledHistory> = {}): MatchSettledHistory {
    return {
      held: emptyHeld,
      viewerUserId: 'u1',
      hostUserId: 'u1',
      acceptedCount: 5,
      winnerUserId: 'u1',
      honorKinds: ['champion'],
      playedEveryDay: false,
      giantSlayer: false,
      lastMinute: false,
      runItBack: false,
      month: month({ month: '2027-05', contestsFinished: 3 }),
      ...overrides,
    };
  }

  it('awards Squad up, Champion, and Squad May', () => {
    expect(ids(awardsForMatchSettled(settle()))).toEqual(
      expect.arrayContaining(['squad_up', 'champion', 'squad_may_2027']),
    );
  });

  it('needs five on the board for Squad up', () => {
    expect(ids(awardsForMatchSettled(settle({ acceptedCount: 4 })))).not.toContain('squad_up');
  });

  it('awards All in for playing every day, win or lose', () => {
    expect(ids(awardsForMatchSettled(settle()))).not.toContain('iron_week');
    const lost = settle({ playedEveryDay: true, winnerUserId: 'u2', honorKinds: [] });
    expect(ids(awardsForMatchSettled(lost))).toContain('iron_week');
    expect(
      awardsForMatchSettled({ ...lost, held: held([['iron_week', 0, 1]]) }).find(
        (award) => award.badgeId === 'iron_week',
      )?.incrementCount,
    ).toBe(true);
  });

  it('only counts Champion and Biggest day in a contest of four or more', () => {
    const small = settle({ acceptedCount: 3, honorKinds: ['champion', 'biggest_day', 'comeback'] });
    expect(ids(awardsForMatchSettled(small))).not.toContain('champion');
    expect(ids(awardsForMatchSettled(small))).not.toContain('biggest_day');
    expect(ids(awardsForMatchSettled(small))).toContain('comeback');
    const four = settle({ acceptedCount: 4, honorKinds: ['champion', 'biggest_day'] });
    expect(ids(awardsForMatchSettled(four))).toEqual(expect.arrayContaining(['champion', 'biggest_day']));
  });

  it('does not award Squad up to a guest', () => {
    expect(ids(awardsForMatchSettled(settle({ viewerUserId: 'u2', hostUserId: 'u1' })))).not.toContain(
      'squad_up',
    );
  });

  it('awards hidden contest badges when the facts hold', () => {
    expect(
      ids(
        awardsForMatchSettled(
          settle({ giantSlayer: true, lastMinute: true, runItBack: true, honorKinds: [] }),
        ),
      ),
    ).toEqual(expect.arrayContaining(['giant_slayer', 'last_minute', 'run_it_back']));
  });

  it('increments a repeatable honor the viewer already holds', () => {
    const awards = awardsForMatchSettled(settle({ held: held([['champion', 0, 2]]) }));
    expect(awards.find((award) => award.badgeId === 'champion')?.incrementCount).toBe(true);
  });

  it.each([
    'comeback',
    'photo_finish',
    'fastest_set',
    'best_set',
    'biggest_day',
  ] as const)('awards the %s honor the viewer holds', (kind) => {
    expect(ids(awardsForMatchSettled(settle({ honorKinds: [kind] })))).toContain(kind);
    expect(
      ids(awardsForMatchSettled(settle({ honorKinds: [kind], held: held([[kind, 0, 1]]) }))),
    ).toContain(kind);
  });
});

describe('streak and deck awards', () => {
  function streak(overrides: Partial<StreakHistory> = {}): StreakHistory {
    return {
      held: emptyHeld,
      currentStreakDays: 1,
      currentStreakWeeks: 0,
      activeDayCount: 1,
      month: '2026-12',
      ...overrides,
    };
  }

  it('awards On a run bronze at 8 weeks in a row', () => {
    expect(ids(awardsForStreak(streak({ currentStreakWeeks: 7 }), month()))).toEqual([]);
    expect(ids(awardsForStreak(streak({ currentStreakWeeks: 8 }), month()))).toEqual(['on_a_run']);
  });

  it('awards The long game for days moved, whatever the run', () => {
    expect(ids(awardsForStreak(streak({ activeDayCount: 49 }), month()))).toEqual([]);
    expect(awardsForStreak(streak({ activeDayCount: 150 }), month())[0]).toMatchObject({
      badgeId: 'long_game',
      eventLevels: [1, 2],
    });
  });

  it('keeps a level earned when the run was counted in days', () => {
    const awards = awardsForStreak(
      streak({ currentStreakWeeks: 8, held: held([['on_a_run', 2]]) }),
      month(),
    );
    expect(awards).toEqual([]);
  });

  it('awards Halfway when a 30-day run ends in June', () => {
    const history = streak({ currentStreakDays: 30, month: '2027-06' });
    expect(ids(awardsForStreak(history, month({ month: '2027-06' })))).toContain('halfway_2027');
  });

  it('awards Perfect week after seven cleared deck days', () => {
    const history: DeckDayHistory = { held: emptyHeld, consecutiveClearedDays: 7 };
    expect(ids(awardsForDeckDay(history))).toEqual(['perfect_week']);
    expect(ids(awardsForDeckDay({ held: emptyHeld, consecutiveClearedDays: 6 }))).toEqual([]);
  });
});

describe('catalogue coverage', () => {
  it('offers five badges, each in the catalogue', () => {
    expect(BADGE_ACTIVE_IDS).toHaveLength(5);
    for (const id of BADGE_ACTIVE_IDS) {
      expect(BADGE_CATALOGUE.some((badge) => badge.id === id), id).toBe(true);
    }
  });
});
