import { membersWhoJustJoined } from './group-join-moment';
import { standing } from './testing/match-fixtures';

describe('membersWhoJustJoined', () => {
  it('detects pending to active', () => {
    const previous = [standing({ userId: 'ada', isPending: true })];
    const next = [standing({ userId: 'ada', isPending: false, displayName: 'Ada' })];
    expect(membersWhoJustJoined(previous, next)).toEqual([next[0]]);
  });

  it('detects a brand-new member', () => {
    const previous = [standing({ userId: 'me', isYou: true })];
    const next = [
      ...previous,
      standing({ userId: 'ada', displayName: 'Ada', isPending: false }),
    ];
    expect(membersWhoJustJoined(previous, next)).toEqual([next[1]]);
  });

  it('ignores the viewer and unchanged rows', () => {
    const row = standing({ userId: 'ada' });
    expect(membersWhoJustJoined([row], [row])).toEqual([]);
    expect(membersWhoJustJoined(null, [row])).toEqual([]);
  });
});