import type { MatchHonor } from '@product/client';
import { boardAccolades, topAccoladeByUser } from './accolades';

function honor(kind: MatchHonor['kind'], proof: string, userId = 'me'): MatchHonor {
  return {
    kind,
    userId,
    displayName: 'Nurul',
    title: 'x',
    proof,
    shareText: 'share',
    palette: kind,
  };
}

const reps = { metric: 'pushups', scoringMode: 'cumulative_total' } as const;

describe('accolades', () => {
  it('says each title and its proof in plain words, best first', () => {
    const honors = [
      honor('first_score', 'Opened the board'),
      honor('biggest_day', '92 in one day'),
      honor('best_set', '64 in one go'),
      honor('fastest_set', '40 in 31s'),
      honor('photo_finish', 'Same score · second by a moment'),
      honor('comeback', '5th → 2nd'),
    ];
    const lines = boardAccolades({ ...reps, honors }).map((a) => `${a.title} · ${a.proof}`);

    expect(lines).toEqual([
      'Comeback King · 5th to 2nd',
      'Photo finish · same score, second by a moment',
      'Fastest set · 40 in 31s',
      'Set beast · 64 in one go',
      'Day crusher · 92 in one day',
      'First blood · opened the board',
    ]);
  });

  it('leaves winning to the podium and playing every day to the badge', () => {
    const honors = [honor('champion', '412'), honor('iron_week', '7/7 days')];
    expect(boardAccolades({ ...reps, honors })).toEqual([]);
    expect(boardAccolades(reps)).toEqual([]);
  });

  it('counts in what the contest counts', () => {
    const honors = [honor('best_set', '130 in one go'), honor('fastest_set', '130 in 130s')];
    expect(boardAccolades({ ...reps, metric: 'plank', honors })).toMatchObject([
      { kind: 'best_set', figure: '2:10', proof: '2:10 in one go' },
    ]);
    expect(
      boardAccolades({ ...reps, metric: 'walk', honors: [honor('biggest_day', '52 in one day')] }),
    ).toMatchObject([{ figure: '52', figureNote: 'minutes in one day' }]);
  });

  it('shows the server’s own words when it cannot read them', () => {
    const [accolade] = boardAccolades({ ...reps, honors: [honor('comeback', 'From nowhere')] });
    expect(accolade).toMatchObject({ proof: 'From nowhere', startedAt: null });
  });

  it('gives each person their best one', () => {
    const honors = [
      honor('best_set', '64 in one go'),
      honor('comeback', '5th → 2nd'),
      honor('biggest_day', '92 in one day', 'ada'),
    ];
    const best = topAccoladeByUser({ ...reps, honors });
    expect(best.get('me')?.title).toBe('Comeback King');
    expect(best.get('ada')?.title).toBe('Day crusher');
  });
});
