import { describe, expect, it } from 'vitest';
import type { StandingEvent, StandingParticipant } from './match-standings.js';
import {
  targetsByDay,
  weekCountFor,
  weeklyRoundsFor,
  weekPodiumsFor,
  weeksFor,
} from './weekly-rounds.js';

const RULES = { scoringMode: 'cumulative_total', metric: 'pushups' } as const;
const START = new Date('2026-12-01T09:00:00.000Z');
const DAY_MS = 86_400_000;

const contest = (days: number) => ({
  rules: RULES,
  startsAt: START,
  endsAt: new Date(START.getTime() + days * DAY_MS),
  timeZone: 'UTC',
});

const member = (userId: string, isPending = false): StandingParticipant => ({
  userId,
  displayName: userId,
  image: null,
  isHost: false,
  isPending,
});

/** Day 0 is the contest's first day; negative days are history. */
function set(userId: string, day: number, count: number, hour = 12): StandingEvent {
  const date = new Date(Date.UTC(2026, 11, 1 + day, hour));
  return { userId, count, dayKey: date.toISOString().slice(0, 10), occurredAt: date };
}

const usual = (userId: string, count: number) =>
  [-7, -6, -5, -4, -3, -2, -1].map((day) => set(userId, day, count));

function rounds(input: {
  users?: StandingParticipant[];
  events: StandingEvent[];
  history?: StandingEvent[];
  day: number;
  viewerId?: string;
  days?: number;
}) {
  const users = input.users ?? [member('ada'), member('star'), member('bola')];
  return weeklyRoundsFor({
    ...contest(input.days ?? 30),
    participants: users,
    events: input.events,
    attempts: input.events.map((event) => ({ ...event, durationSeconds: 60 })),
    history: input.history ?? [],
    acceptedAtByUser: new Map(users.map((user) => [user.userId, START])),
    viewerId: input.viewerId ?? 'ada',
    now: new Date(Date.UTC(2026, 11, 1 + input.day, 20)),
  });
}

const score = (result: ReturnType<typeof rounds>, userId: string) =>
  result?.standings.find((row) => row.userId === userId)?.score;

describe('weeks', () => {
  it('only splits total contests of two weeks or more', () => {
    expect(weekCountFor(contest(13))).toBeNull();
    expect(weekCountFor(contest(14))).toBe(2);
    expect(weekCountFor(contest(30))).toBe(4);
    expect(
      weekCountFor({ ...contest(30), rules: { ...RULES, scoringMode: 'best_single' } }),
    ).toBeNull();
  });

  it('keeps leftover days in the last week and closes weeks at local midnight', () => {
    const weeks = weeksFor({ ...contest(30), timeZone: 'Africa/Lagos' });
    expect(weeks.map((week) => week.dayKeys.length)).toEqual([7, 7, 7, 10]);
    expect(weeks[0]?.endsAt.toISOString()).toBe('2026-12-07T23:00:00.000Z');
    expect(weeks[3]?.endsAt).toEqual(contest(30).endsAt);
  });
});

describe('your number', () => {
  const weeks = weeksFor(contest(30));
  const totals = (events: StandingEvent[]) =>
    new Map(events.map((event) => [event.dayKey, event.count]));

  it('sits a bit under a usual active day', () => {
    expect(targetsByDay(totals(usual('ada', 33)), weeks).get('2026-12-01')).toBe(30);
  });

  it('is unknown until there is an active day, then learns daily', () => {
    const days = targetsByDay(totals([set('ada', 0, 20)]), weeks);
    expect(days.get('2026-12-01')).toBeNull();
    expect(days.get('2026-12-02')).toBe(18);
  });

  it('catches up after one week when somebody held back beforehand', () => {
    const played = [0, 1, 2, 3, 4, 5, 6].map((day) => set('ada', day, 40));
    const days = targetsByDay(totals([...usual('ada', 10), ...played]), weeks);
    expect(days.get('2026-12-01')).toBe(9);
    expect(days.get('2026-12-08')).toBe(36);
  });

  it('eases off by a tenth a week at most', () => {
    const quiet = [0, 1, 2, 3, 4, 5, 6].map((day) => set('ada', day, 5));
    const days = targetsByDay(
      totals([...[-3, -2, -1].map((day) => set('ada', day, 100)), ...quiet]),
      weeks,
    );
    expect(days.get('2026-12-01')).toBe(90);
    expect(days.get('2026-12-08')).toBe(81);
  });
});

describe('weekly rounds', () => {
  const history = [...usual('ada', 33), ...usual('star', 200), ...usual('bola', 20)];

  it('ranks a week on what was done in it', () => {
    const events = [set('ada', 0, 20, 8), set('ada', 1, 30), set('star', 2, 40)];
    const result = rounds({ events, history, day: 3 });
    expect(result?.standings.slice(0, 2)).toEqual([
      { userId: 'ada', rank: 1, score: 50 },
      { userId: 'star', rank: 2, score: 40 },
    ]);
  });

  it('shows only the viewer a number, and it changes no score', () => {
    const events = [set('ada', 0, 15, 8), set('ada', 0, 25, 9)];
    const result = rounds({ events, history, day: 0 });
    expect(result).toMatchObject({ yourTarget: 30, yourToday: 40 });
    expect(score(result, 'ada')).toBe(40);
  });

  it('starts everybody level and hands over the week that closed', () => {
    const events = [set('ada', 0, 38), set('star', 1, 200), set('bola', 2, 30, 10)];
    const result = rounds({ events, history, day: 7 });
    expect(result?.week).toBe(2);
    expect(result?.standings.every((row) => row.score === 0)).toBe(true);
    expect(result?.lastWeek).toMatchObject({ week: 1 });
    expect(result?.lastWeek?.standings.map((row) => row.score)).toEqual([200, 38, 30]);
    const kinds = result?.lastWeek?.honors.map((honor) => honor.kind);
    expect(kinds).toContain('first_score');
    expect(kinds).not.toContain('champion');
  });

  it('has no closed week when nobody scored in it', () => {
    expect(rounds({ events: [], history, day: 8 })?.lastWeek).toBeNull();
  });

  it('counts a newcomer’s first set and shows no number yet', () => {
    const result = rounds({ events: [set('ada', 0, 3)], day: 0 });
    expect(score(result, 'ada')).toBe(3);
    expect(result).toMatchObject({ yourTarget: null });
  });

  it('never scores a pending seat', () => {
    const users = [member('ada'), member('star', true)];
    const result = rounds({ users, events: [set('star', 0, 500)], history, day: 0 });
    expect(score(result, 'star')).toBe(0);
  });

  it('is absent for a one-week contest', () => {
    expect(rounds({ events: [], day: 0, days: 7 })).toBeNull();
  });
});

describe('week podiums at the end', () => {
  const podiums = (users: StandingParticipant[], events: StandingEvent[], days = 30) =>
    weekPodiumsFor({ ...contest(days), participants: users, events })?.places.map(
      (place) => `${place.week}:${place.rank}:${place.userId}:${place.score}`,
    );
  const four = ['ada', 'bola', 'cy', 'dee'].map((name) => member(name));

  it('lists the first three of each week, in week order', () => {
    const events = [
      ...[0, 1, 2].map((day) => set('ada', day, 10)),
      ...[0, 1].map((day) => set('bola', day, 10)),
      set('cy', 0, 10),
      set('dee', 8, 10),
    ];
    expect(podiums(four, events)).toEqual(['1:1:ada:30', '1:2:bola:20', '1:3:cy:10', '2:1:dee:10']);
  });

  it('never calls last place a podium', () => {
    const pair = four.slice(0, 2);
    const events = [set('ada', 0, 10), set('ada', 1, 10), set('bola', 0, 10)];
    expect(podiums(pair, events)).toEqual(['1:1:ada:20']);
    expect(podiums([...pair, member('eve', true)], events)).toEqual(['1:1:ada:20']);
  });

  it('shares a place between people level on score', () => {
    const events = ['ada', 'bola'].map((name) => set(name, 0, 10));
    expect(podiums(four, events)).toEqual(['1:1:ada:10', '1:1:bola:10']);
  });

  it('is absent for a contest too short for weeks', () => {
    expect(podiums(four, [], 7)).toBeUndefined();
  });
});
