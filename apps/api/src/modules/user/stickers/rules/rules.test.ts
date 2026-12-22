import { STICKER_CATALOGUE, STICKER_LAUNCH_CATALOGUE } from '@product/contract';
import { describe, expect, it } from 'vitest';
import type {
  CameraSetFact,
  CameraSetHistory,
  DeckDayHistory,
  HeldById,
  LimitedMonthTally,
  MatchAttemptHistory,
  MatchSettledHistory,
  StreakHistory,
} from '../types/sticker-award.js';
import { awardsForCameraSet, awardsForDeckDay, awardsForMatchAttempt, awardsForMatchSettled, awardsForStreak } from './evaluate.js';
import { crossedLadderLevels } from './ladder.js';

const emptyHeld: HeldById = new Map();

function held(entries: Array<[string, number, number?]>): HeldById {
  return new Map(
    entries.map(([stickerId, level, count]) => [
      stickerId,
      { stickerId, level, count: count ?? 1 },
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
    isFirstCameraSet: false,
    previousBestByMetric: new Map(),
    personalBestMetricsToday: new Set(),
    month: month(),
    ...overrides,
  };
}

function ids(awards: { stickerId: string }[]): string[] {
  return awards.map((award) => award.stickerId);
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
  it('awards First rep on the first camera-counted set', () => {
    const awards = awardsForCameraSet(
      cameraFact({ count: 8 }),
      cameraHistory({ isFirstCameraSet: true }),
    );
    expect(ids(awards)).toContain('first_rep');
  });

  it('does not award First rep twice', () => {
    const awards = awardsForCameraSet(
      cameraFact(),
      cameraHistory({ isFirstCameraSet: true, held: held([['first_rep', 0]]) }),
    );
    expect(ids(awards)).not.toContain('first_rep');
  });

  it('awards Push-up power bronze at 25 and gold at 100', () => {
    expect(
      awardsForCameraSet(cameraFact({ count: 25 }), cameraHistory()).find(
        (award) => award.stickerId === 'pushup_power',
      )?.persistLevel,
    ).toBe(1);
    expect(
      awardsForCameraSet(cameraFact({ count: 100 }), cameraHistory()).find(
        (award) => award.stickerId === 'pushup_power',
      ),
    ).toMatchObject({ persistLevel: 3, eventLevels: [1, 2, 3], announceLevel: 3 });
  });

  it('just misses Push-up power bronze at 24', () => {
    expect(ids(awardsForCameraSet(cameraFact({ count: 24 }), cameraHistory()))).not.toContain(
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
    ['burpees', 'no_breaks', 15, 14],
    ['sit_ups', 'core_memory', 30, 29],
    ['jumping_jacks', 'star_jumper', 50, 49],
    ['mountain_climbers', 'summit', 50, 49],
    ['lunges', 'long_stride', 30, 29],
  ] as const)('awards %s bronze and misses one short', (metric, stickerId, bronze, miss) => {
    expect(
      ids(awardsForCameraSet(cameraFact({ metric, count: bronze }), cameraHistory())),
    ).toContain(stickerId);
    expect(
      ids(awardsForCameraSet(cameraFact({ metric, count: miss }), cameraHistory())),
    ).not.toContain(stickerId);
  });

  it('counts plank seconds and GPS walk metres', () => {
    expect(
      ids(
        awardsForCameraSet(
          cameraFact({ metric: 'plank', count: 0, durationSeconds: 60 }),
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
            distanceMeters: 5_000,
          }),
          cameraHistory(),
        ),
      ),
    ).toContain('long_way_round');
  });

  it('awards Early bird before 6:00 and After dark from 22:00', () => {
    expect(
      ids(
        awardsForCameraSet(
          cameraFact({ occurredAt: new Date('2026-12-17T05:30:00.000Z') }),
          cameraHistory(),
        ),
      ),
    ).toContain('early_bird');
    expect(
      ids(
        awardsForCameraSet(
          cameraFact({ occurredAt: new Date('2026-12-17T22:00:00.000Z') }),
          cameraHistory(),
        ),
      ),
    ).toContain('after_dark');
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
  ] as const)('awards limited %s when the month tally lands', (monthKey, tally, stickerId) => {
    const awards = awardsForCameraSet(
      cameraFact(),
      cameraHistory({ month: month({ month: monthKey, ...tally }) }),
    );
    expect(ids(awards)).toContain(stickerId);
  });
});

describe('match attempt awards', () => {
  it("awards Got 'em after passing someone, once", () => {
    const history: MatchAttemptHistory = {
      held: emptyHeld,
      passedSomeone: true,
      isFirstScore: false,
    };
    expect(ids(awardsForMatchAttempt(history))).toEqual(['got_em']);
    expect(
      ids(awardsForMatchAttempt({ ...history, held: held([['got_em', 0]]) })),
    ).toEqual([]);
  });

  it('awards First score and increments a repeat', () => {
    const first = awardsForMatchAttempt({
      held: emptyHeld,
      passedSomeone: false,
      isFirstScore: true,
    });
    expect(first[0]).toMatchObject({ stickerId: 'first_score', incrementCount: false });

    const again = awardsForMatchAttempt({
      held: held([['first_score', 0, 1]]),
      passedSomeone: false,
      isFirstScore: true,
    });
    expect(again[0]).toMatchObject({ stickerId: 'first_score', incrementCount: true });
  });
});

describe('match settled awards', () => {
  function settle(overrides: Partial<MatchSettledHistory> = {}): MatchSettledHistory {
    return {
      held: emptyHeld,
      viewerUserId: 'u1',
      hostUserId: 'u1',
      acceptedCount: 3,
      viewerAccepted: true,
      winnerUserId: 'u1',
      honorKinds: ['champion'],
      giantSlayer: false,
      lastMinute: false,
      runItBack: false,
      month: month({ month: '2027-05', contestsFinished: 3 }),
      ...overrides,
    };
  }

  it('awards In the game, Squad up, Champion, and Squad May', () => {
    expect(ids(awardsForMatchSettled(settle()))).toEqual(
      expect.arrayContaining(['in_the_game', 'squad_up', 'champion', 'squad_may_2027']),
    );
  });

  it('does not award Squad up to a guest', () => {
    expect(ids(awardsForMatchSettled(settle({ viewerUserId: 'u2', hostUserId: 'u1' })))).not.toContain(
      'squad_up',
    );
  });

  it('awards hidden contest stickers when the facts hold', () => {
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
    expect(awards.find((award) => award.stickerId === 'champion')?.incrementCount).toBe(true);
  });

  it.each([
    'comeback',
    'photo_finish',
    'fastest_set',
    'best_set',
    'biggest_day',
    'iron_week',
  ] as const)('awards the %s honor the viewer holds', (kind) => {
    expect(ids(awardsForMatchSettled(settle({ honorKinds: [kind] })))).toContain(kind);
    expect(
      ids(awardsForMatchSettled(settle({ honorKinds: [kind], held: held([[kind, 0, 1]]) }))),
    ).toContain(kind);
  });
});

describe('streak and deck awards', () => {
  it('awards On a run bronze at 7 and Year one at 365', () => {
    const history: StreakHistory = { held: emptyHeld, currentStreakDays: 7, month: '2026-12' };
    expect(ids(awardsForStreak(history, month()))).toContain('on_a_run');
    expect(
      ids(awardsForStreak({ ...history, currentStreakDays: 6 }, month())),
    ).not.toContain('on_a_run');
    expect(
      ids(awardsForStreak({ ...history, currentStreakDays: 365 }, month())),
    ).toContain('year_one');
  });

  it('awards Halfway when a 30-day run ends in June', () => {
    const history: StreakHistory = { held: emptyHeld, currentStreakDays: 30, month: '2027-06' };
    expect(ids(awardsForStreak(history, month({ month: '2027-06' })))).toContain('halfway_2027');
  });

  it('awards Perfect week after seven cleared deck days', () => {
    const history: DeckDayHistory = { held: emptyHeld, consecutiveClearedDays: 7 };
    expect(ids(awardsForDeckDay(history))).toEqual(['perfect_week']);
    expect(ids(awardsForDeckDay({ held: emptyHeld, consecutiveClearedDays: 6 }))).toEqual([]);
  });
});

describe('catalogue coverage', () => {
  it('names every launch sticker in at least one rule path', () => {
    const covered = new Set<string>([
      'first_rep',
      'in_the_game',
      'got_em',
      'squad_up',
      'pushup_power',
      'leg_day',
      'iron_plank',
      'no_breaks',
      'core_memory',
      'star_jumper',
      'summit',
      'long_stride',
      'long_way_round',
      'on_a_run',
      'year_one',
      'champion',
      'comeback',
      'photo_finish',
      'fastest_set',
      'best_set',
      'biggest_day',
      'first_score',
      'iron_week',
      'early_bird',
      'after_dark',
      'giant_slayer',
      'last_minute',
      'run_it_back',
      'perfect_week',
      'double_up',
    ]);

    for (const sticker of STICKER_LAUNCH_CATALOGUE) {
      expect(covered.has(sticker.id), sticker.id).toBe(true);
    }

    for (const sticker of STICKER_CATALOGUE.filter((row) => row.group === 'limited')) {
      expect(sticker.month).toBeTruthy();
    }
  });
});
