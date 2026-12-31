import { dayCardContent } from './day-share';
import type { DayShareContent } from './types/day-share';

const day: DayShareContent = {
  weekday: 'Thursday',
  dateLabel: '22 October',
  completedCount: 2,
  totalCount: 2,
  pointsToday: 500,
  streakWeeks: 11,
  kinds: ['strength', 'gym'],
};

describe('dayCardContent', () => {
  it('leads with the run', () => {
    expect(dayCardContent(day)).toMatchObject({
      moment: 'day',
      value: '11',
      what: 'weeks running',
      headline: ['weeks running.', 'Day cleared.'],
      foot: '2 of 2 done, Thursday',
      dayCards: ['strength', 'gym'],
    });
  });

  it('counts the day before there is a run', () => {
    expect(
      dayCardContent({ ...day, streakWeeks: 1, completedCount: 3, totalCount: 3 }),
    ).toMatchObject({
      value: '3',
      what: 'done today',
      headline: ['done today.', 'That’s the day.'],
      foot: 'That’s the day.',
    });
  });

  it('never mentions points', () => {
    expect(JSON.stringify(dayCardContent(day))).not.toContain('500');
  });

  it('fans out four cards at most, and none when the day did not send them', () => {
    const kinds: DayShareContent['kinds'] = ['strength', 'gym', 'walk', 'mobility', 'strength'];
    expect(dayCardContent({ ...day, kinds }).dayCards).toHaveLength(4);
    expect(dayCardContent({ ...day, kinds: undefined })).not.toHaveProperty('dayCards');
  });
});
