import { groupStakeFor, rivalFor, standingsFor } from './group-stakes';
import { groupStanding, liveGroup } from './testing/today-fixtures';

const NOW = new Date('2026-08-28T12:00:00.000Z');

describe('rivalFor', () => {
  it('names the person just above you', () => {
    const rival = rivalFor(liveGroup().roster);

    expect(rival?.standing.displayName).toBe('Jess');
    expect(rival?.gap).toBe(6);
  });

  it('names the person just below when you are first', () => {
    const rival = rivalFor([
      groupStanding({ userId: 'u1', displayName: 'Ada', rank: 1, score: 20, isYou: true }),
      groupStanding({ userId: 'jess', displayName: 'Jess', rank: 2, score: 14 }),
    ]);

    expect(rival?.standing.displayName).toBe('Jess');
    expect(rival?.gap).toBe(-6);
  });

  it('skips a seat that has not accepted', () => {
    const rival = rivalFor([
      groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 20, isPending: true }),
      groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 14, isYou: true }),
      groupStanding({ userId: 'sam', displayName: 'Sam', rank: 3, score: 8 }),
    ]);

    expect(rival?.standing.displayName).toBe('Sam');
  });

  it('has no rival when you are the only one playing', () => {
    expect(
      rivalFor([groupStanding({ userId: 'u1', rank: 1, isYou: true })]),
    ).toBeNull();
  });
});

describe('standingsFor', () => {
  it('falls back to the roster when standings are absent', () => {
    const match = liveGroup();
    expect(standingsFor(match)).toBe(match.roster);
  });

  it('uses the full standings when they arrived', () => {
    const standings = [
      groupStanding({ userId: 'u1', rank: 1, isYou: true, score: 4 }),
      groupStanding({ userId: 'jess', rank: 2, score: 1 }),
    ];
    expect(standingsFor(liveGroup({ standings }))).toBe(standings);
  });
});

describe('groupStakeFor', () => {
  it('is moved ahead when the rival just scored and is now in front', () => {
    const stake = groupStakeFor(
      liveGroup({
        lastMove: { displayName: 'Jess', image: null, movedAt: NOW.toISOString() },
      }),
      NOW,
    );

    expect(stake).toBe('moved_ahead');
  });

  it('is ending today when less than a day remains', () => {
    expect(groupStakeFor(liveGroup({ endsAt: '2026-08-29T08:00:00.000Z' }), NOW)).toBe('ends_today');
  });

  it('is close behind when the gap is one set', () => {
    expect(groupStakeFor(liveGroup(), NOW)).toBe('close_behind');
  });

  it('is only behind when the gap is too wide to close in one go', () => {
    const stake = groupStakeFor(
      liveGroup({
        yourScore: 2,
        roster: [
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 40 }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 2, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(stake).toBe('behind');
  });

  it('keeps the person who got there first as the rival when scores match', () => {
    const rival = rivalFor([
      groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 20 }),
      groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 20, isYou: true }),
    ]);

    expect(rival?.standing.displayName).toBe('Jess');
    expect(rival?.gap).toBe(0);
  });

  it('is tied when the scores match, even if they got there first', () => {
    const stake = groupStakeFor(
      liveGroup({
        yourScore: 20,
        yourRank: 2,
        roster: [
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 20 }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 20, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(stake).toBe('tied');
  });

  it('asks a streak member who has not gone today to show up', () => {
    const stake = groupStakeFor(
      liveGroup({
        scoringMode: 'days_completed',
        yourScore: 3,
        roster: [
          groupStanding({
            userId: 'u1',
            displayName: 'Ada',
            rank: 1,
            score: 3,
            isYou: true,
            doneToday: false,
          }),
          groupStanding({
            userId: 'jess',
            displayName: 'Jess',
            rank: 2,
            score: 2,
            doneToday: true,
          }),
        ],
      }),
      NOW,
    );

    expect(stake).toBe('not_started_today');
  });

  it('is settled once you have gone today and lead', () => {
    const stake = groupStakeFor(
      liveGroup({
        yourScore: 22,
        yourRank: 1,
        roster: [
          groupStanding({
            userId: 'u1',
            displayName: 'Ada',
            rank: 1,
            score: 22,
            isYou: true,
            doneToday: true,
          }),
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 2, score: 14 }),
        ],
      }),
      NOW,
    );

    expect(stake).toBe('settled_today');
  });

  it('is leading when you are ahead and have not gone yet today', () => {
    const stake = groupStakeFor(
      liveGroup({
        yourScore: 22,
        yourRank: 1,
        roster: [
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 1, score: 22, isYou: true }),
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 2, score: 14 }),
        ],
      }),
      NOW,
    );

    expect(stake).toBe('leading');
  });
});
