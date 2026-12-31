import type { MatchListItem } from '@product/client';
import {
  finishLabel,
  pastGroupMeta,
  pastGroupSections,
  pastGroupsSummary,
} from './group-history';

function item(overrides: Partial<MatchListItem>): MatchListItem {
  return {
    id: 'm1',
    title: 'vs Ada',
    metric: 'pushups',
    scoringMode: 'best_single',
    dailyScope: 'any_challenge',
    endsAt: '2026-10-19T18:00:00.000Z',
    status: 'completed',
    participantCount: 2,
    yourScore: 32,
    yourBestCount: 32,
    yourRank: 1,
    roster: [],
    lastMove: null,
    ...overrides,
  };
}

const now = new Date('2026-10-22T12:00:00.000Z');

describe('pastGroupSections', () => {
  it('files ended groups under the month they ended, newest first', () => {
    const sections = pastGroupSections(
      [
        item({ id: 'sep', endsAt: '2026-09-28T10:00:00.000Z' }),
        item({ id: 'oct-12', endsAt: '2026-10-12T10:00:00.000Z' }),
        item({ id: 'oct-19', endsAt: '2026-10-19T10:00:00.000Z' }),
      ],
      now,
    );

    expect(
      sections.map((section) => [section.label, section.items.map((entry) => entry.id)]),
    ).toEqual([
      ['October', ['oct-19', 'oct-12']],
      ['September', ['sep']],
    ]);
  });
});

describe('past group rows', () => {
  it('says where you finished, and nothing for a cancelled group', () => {
    expect(finishLabel(item({ yourRank: 2 }))).toBe('2nd');
    expect(finishLabel(item({ status: 'cancelled' }))).toBe('–');
    expect(pastGroupMeta(item({}))).toBe('Push-up best set · ended 19 Oct');
    expect(
      pastGroupMeta(item({ status: 'cancelled', metric: 'walk', scoringMode: 'cumulative_total' })),
    ).toBe('Walking total · cancelled');
  });

  it('counts wins on the folded row', () => {
    expect(pastGroupsSummary({ endedCount: 2, wonCount: 1 })).toBe('2 ended · you won 1');
    expect(pastGroupsSummary({ endedCount: 2, wonCount: 0 })).toBe('2 ended');
  });
});
