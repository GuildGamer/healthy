export type PushCopy = { title: string; body: string };

function weeksLabel(weeks: number): string {
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}

/** "5 weeks", or "streak" while there is only one to speak of. */
function runLabel(weeks: number): string {
  return weeks === 1 ? 'streak' : weeksLabel(weeks);
}

/** The last day, or two, on which this week can still count. */
export function lastChanceCopy(weeks: number, neededDays: number): PushCopy {
  const next = weeksLabel(weeks + 1);
  return neededDays === 1
    ? { title: `One more day to ${next}`, body: 'Any activity counts. You have until midnight.' }
    : { title: `Two more days to ${next}`, body: 'Today and tomorrow does it. Any activity counts.' };
}

export function recoveryOfferCopy(weeks: number): PushCopy {
  return {
    title: `Your ${runLabel(weeks)} can carry on`,
    body: 'Do a set today and a recovery covers last week.',
  };
}

export function recoveryLastDayCopy(weeks: number): PushCopy {
  return {
    title: `Last day to keep your ${runLabel(weeks)}`,
    body: `One set before midnight and ${weeks === 1 ? 'it carries' : 'they carry'} on.`,
  };
}
