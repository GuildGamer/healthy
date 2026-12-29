import { boardLeadLine, duelStatus, podiumStandings } from './board-lead';
import { liveBoard, standing } from './testing/match-fixtures';

const NOW = new Date('2026-12-29T10:00:00.000Z');
const IN_TWO_DAYS = '2026-12-31T12:00:00.000Z';

const ada = (score: number, doneToday = false) =>
  standing({ userId: 'ada', displayName: 'Ada', rank: 1, score, doneToday });
const you = (score: number) =>
  standing({ userId: 'me', displayName: 'Nurul', rank: 2, score, isYou: true });

describe('podiumStandings', () => {
  it('leaves out pending seats and people without a score', () => {
    const rows = [ada(52), you(0), standing({ userId: 'p', score: 3, isPending: true })];
    expect(podiumStandings(rows).map((row) => row.userId)).toEqual(['ada']);
  });
});

describe('boardLeadLine', () => {
  const bestSet = { scoringMode: 'best_single', metric: 'pushups' } as const;

  it('names the set to beat when one set decides it', () => {
    const match = liveBoard({ ...bestSet, standings: [ada(52), you(47)] });
    expect(boardLeadLine(match)).toBe('Beat 52 in one set to take the lead');
  });

  it('reads a hold as time', () => {
    const match = liveBoard({
      scoringMode: 'best_single',
      metric: 'plank',
      standings: [ada(80), you(60)],
    });
    expect(boardLeadLine(match)).toBe('Beat 1:20 in one hold to take the lead');
  });

  it('counts what is missing when everything adds up', () => {
    const match = liveBoard({ standings: [ada(112), you(86)] });
    expect(boardLeadLine(match)).toBe('27 more minutes to take the lead');
  });

  it('says how long you have to hold the top spot', () => {
    const match = liveBoard({
      ...bestSet,
      endsAt: IN_TWO_DAYS,
      standings: [you(52), ada(47)],
    });
    expect(boardLeadLine(match, NOW)).toBe('2 days to hold the top spot');
  });

  it('stays quiet once it is over or before anyone scores', () => {
    expect(boardLeadLine(liveBoard({ status: 'completed' }))).toBeNull();
    expect(boardLeadLine(liveBoard({ standings: [ada(0), you(0)] }))).toBeNull();
  });
});

describe('duelStatus', () => {
  const rules = { scoringMode: 'best_single', metric: 'pushups' } as const;

  it('says who is ahead and whether they have moved today', () => {
    expect(duelStatus(liveBoard({ ...rules, standings: [you(41), ada(36)] }))).toEqual({
      headline: 'You’re 5 ahead',
      detail: 'No push-ups from Ada yet today.',
    });
    expect(duelStatus(liveBoard({ ...rules, standings: [ada(41, true), you(36)] }))).toEqual({
      headline: 'Ada is 5 ahead',
      detail: null,
    });
  });

  it('is only for two people who have both scored', () => {
    expect(duelStatus(liveBoard())).toBeNull();
    expect(duelStatus(liveBoard({ standings: [ada(41), you(0)] }))).toBeNull();
  });
});
