import { boardCheerSeenKey, unseenBoardCheers } from './board-cheer-seen';

describe('boardCheerSeenKey', () => {
  it('names match, day, sender, and timestamp', () => {
    expect(
      boardCheerSeenKey('m1', '2026-10-22', {
        fromUserId: 'ada',
        sentAt: '2026-10-22T09:00:00.000Z',
      }),
    ).toBe('m1:2026-10-22:ada:2026-10-22T09:00:00.000Z');
  });
});

describe('unseenBoardCheers', () => {
  const cheer = {
    fromUserId: 'ada',
    kind: 'cheer' as const,
    sentAt: '2026-10-22T09:00:00.000Z',
  };

  it('returns cheers not yet marked seen', () => {
    const key = boardCheerSeenKey('m1', '2026-10-22', cheer);
    expect(unseenBoardCheers([cheer], new Set(), 'm1', '2026-10-22')).toEqual([cheer]);
    expect(unseenBoardCheers([cheer], new Set([key]), 'm1', '2026-10-22')).toEqual([]);
  });

  it('ignores nudges', () => {
    expect(
      unseenBoardCheers(
        [{ ...cheer, kind: 'nudge' }],
        new Set(),
        'm1',
        '2026-10-22',
      ),
    ).toEqual([]);
  });
});