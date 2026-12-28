export const STREAK_COPY = {
  offerTitle: 'One day short last week',
  offerTitleMany: (days: number) => `${days} days short last week`,
  offerBody: (days: number, weeks: number) =>
    `Do a set today and ${days === 1 ? 'a recovery fills' : 'recoveries fill'} the gap. Your ${weeksLabel(weeks)} carry on.`,
  doSet: 'Do a set',
  notNow: 'Not now',
  usedTitle: (weeks: number) => `${weeksLabel(weeks)}, still going`,
  usedBody: (days: number) => `Last week is covered. Today is day ${days} of this week.`,
  done: 'Done',
  left: (count: number) => `${count} left this month`,
  recovery: 'Recovery',
  recovered: 'Recovered',
  today: 'Today',
  rowTitle: (weeks: number) => `Keep your ${weeksLabel(weeks)}`,
  rowBody: 'Do a set by Sunday to use a recovery',
  fresh: 'New week, new streak. Three days to go.',
  weekDone: 'That’s your week.',
  inARow: (weeks: number) => (weeks === 1 ? '1 week in a row.' : `${weeks} weeks in a row.`),
  quietTitle: 'Still want this one?',
  quietBody: (weeks: number) =>
    `It’s been ${weeksLabel(weeks)}, so we’ve stopped the daily reminders for it.`,
  keep: 'Keep it',
  remove: 'Remove from my challenges',
  quietNote: 'Your history and points stay. You can add it back any time.',
  kept: 'Kept. We’ll remind you once a week.',
} as const;

export function weeksLabel(weeks: number): string {
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}
