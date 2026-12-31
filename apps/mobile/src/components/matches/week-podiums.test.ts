import { cardWeeks, finalLineByUser, weekPodiumByUser, type WeekPlace } from './week-podiums';

const place = (week: number, rank: number, userId = 'you', score = 9): WeekPlace => ({
  week,
  rank,
  userId,
  score,
});
const podiumFor = (places: WeekPlace[], weekCount = 4) =>
  weekPodiumByUser({ weekPodiums: { weekCount, places } }).get('you')!;

describe('week podiums', () => {
  const board = {
    metric: 'pushups',
    scoringMode: 'cumulative_total',
    honors: [
      {
        kind: 'best_set',
        userId: 'you',
        displayName: 'You',
        title: 'Set beast',
        proof: '64 in one go',
        shareText: 'x',
        palette: 'best_set',
      },
    ],
  } as unknown as Parameters<typeof finalLineByUser>[0];

  it('leads with the best week and adds the next one', () => {
    const lines = finalLineByUser({
      ...board,
      weekPodiums: { weekCount: 4, places: [place(2, 2), place(3, 1), place(1, 1, 'tunde', 1)] },
    });
    expect(lines.get('you')).toEqual({ title: 'Won week 3', proof: '2nd in week 2' });
    expect(lines.get('tunde')).toEqual({ title: 'Won week 1', proof: '1 push-up' });
  });

  it('leaves side titles alone for a contest without weeks', () => {
    expect(finalLineByUser(board).get('you')).toMatchObject({ title: 'Set beast' });
    expect(finalLineByUser({ ...board, weekPodiums: null }).size).toBe(1);
  });

  it('takes the later of two equal weeks as the best', () => {
    expect(podiumFor([place(1, 1), place(4, 1)]).best.week).toBe(4);
  });

  it('draws every week of a short contest', () => {
    expect(cardWeeks(podiumFor([place(2, 1)]))).toEqual([
      { week: 1, rank: null },
      { week: 2, rank: 1 },
      { week: 3, rank: null },
      { week: 4, rank: null },
    ]);
  });

  it('draws the best weeks of a long one, with their neighbours', () => {
    const weeks = cardWeeks(podiumFor([place(9, 2), place(30, 1)], 52));
    expect(weeks).toHaveLength(4);
    expect(weeks.filter((week) => week.rank !== null).map((week) => week.week)).toEqual([9, 30]);
  });
});
