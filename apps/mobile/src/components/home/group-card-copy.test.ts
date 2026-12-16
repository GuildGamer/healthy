import { groupCardCopy } from './group-card-copy';
import { groupStanding, liveGroup } from './testing/today-fixtures';

const NOW = new Date('2026-08-28T12:00:00.000Z');

describe('groupCardCopy', () => {
  it('names the rival and their best set, and asks you to pass them', () => {
    expect(groupCardCopy(liveGroup(), NOW)).toEqual({
      headline: "Jess's best is 20 push-ups.",
      actionLabel: 'Pass Jess',
    });
  });

  it('says how far behind you are in a total', () => {
    const copy = groupCardCopy(liveGroup({ scoringMode: 'cumulative_total' }), NOW);

    expect(copy).toEqual({
      headline: '6 push-ups behind Jess.',
      actionLabel: 'Close the gap',
    });
  });

  it('calls a tie by name and score', () => {
    const copy = groupCardCopy(
      liveGroup({
        yourScore: 20,
        roster: [
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 20 }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 20, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(copy.headline).toBe('Tied with Jess at 20 push-ups.');
    expect(copy.actionLabel).toBe('Break the tie');
  });

  it('names a hold in minutes and seconds', () => {
    const copy = groupCardCopy(
      liveGroup({
        metric: 'plank',
        yourScore: 45,
        roster: [
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 90 }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 45, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(copy.headline).toBe("Jess's hold is 1:30.");
    expect(copy.actionLabel).toBe('Pass Jess');
  });

  it('asks you to add to a lead you already hold', () => {
    const copy = groupCardCopy(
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

    expect(copy).toEqual({
      headline: 'Jess is 8 push-ups behind you.',
      actionLabel: 'Add to your lead',
    });
  });

  it('locks the top spot when the contest ends tonight', () => {
    const copy = groupCardCopy(
      liveGroup({
        endsAt: '2026-08-29T08:00:00.000Z',
        yourScore: 22,
        yourRank: 1,
        roster: [
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 1, score: 22, isYou: true }),
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 2, score: 14 }),
        ],
      }),
      NOW,
    );

    expect(copy).toEqual({
      headline: "Ends tonight. You're top.",
      actionLabel: 'Lock it in',
    });
  });

  it('tells you the rival showed up on a streak day', () => {
    const copy = groupCardCopy(
      liveGroup({
        scoringMode: 'days_completed',
        yourScore: 2,
        roster: [
          groupStanding({
            userId: 'jess',
            displayName: 'Jess',
            rank: 1,
            score: 3,
            doneToday: true,
          }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 2, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(copy).toEqual({
      headline: 'Jess showed up today. Your turn.',
      actionLabel: 'Show up today',
    });
  });

  it('keeps the group title when nobody has scored', () => {
    const copy = groupCardCopy(
      liveGroup({
        yourScore: 0,
        roster: [
          groupStanding({ userId: 'jess', displayName: 'Jess', rank: 1, score: 0 }),
          groupStanding({ userId: 'u1', displayName: 'Ada', rank: 2, score: 0, isYou: true }),
        ],
      }),
      NOW,
    );

    expect(copy.headline).toBe('Push-ups with Jess and Sam');
    expect(copy.actionLabel).toBe('Do a set');
  });
});
