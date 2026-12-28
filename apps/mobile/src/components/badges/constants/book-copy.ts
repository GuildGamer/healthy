export const BOOK_COPY = {
  title: 'Badges',
  backToYou: 'You',
  ofTotal: (earned: number, total: number) => `${earned} of ${total}`,
  rarest: (name: string, heldBy: string | null) =>
    heldBy ? `your rarest is ${name}, held by ${heldBy}` : `your rarest is ${name}`,
  rarestTitle: (name: string) => `Your rarest: ${name}`,
  rarestHeldBy: (band: string, heldBy: string) => `${band} · ${heldBy} of members have it`,
  stripTitle: 'Badges',
  stripNewest: (name: string) => `Newest: ${name}`,
  stripEmpty: 'Your first badge is a hard set away.',
  stripHint: 'Opens your badges',
  closeSheet: 'Close',
  thisMonth: 'This month',
  strength: 'Strength',
  runs: 'Runs',
  contests: 'Contests',
  hidden: 'Hidden',
  limited: 'Limited',
  daysLeft: (days: number) => (days === 1 ? '1 day left' : `${days} days left`),
  groupCount: (earned: number, total: number) => `${earned} of ${total}`,
  earned: 'Earned',
  notEarned: 'Not earned yet',
  wonOnce: 'Won once',
  wonTimes: (count: number) => `Won ${count} times`,
  keptTitle: 'Also yours',
  gone: 'Gone',
  keepPlaying: 'Keep playing',
  notYet: 'Not yet',
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  ofNext: (best: number, next: number) => `${best} of ${next}`,
  times: (count: number) => `×${count}`,
  emptyLead: 'None yet. Every one of these takes real work.',
  loadFailedTitle: 'Your badges didn’t load.',
  loadFailedBody: 'Check your connection and try again.',
  tryAgain: 'Try again',
  hiddenTitle: 'Hidden badge',
  hiddenBody: 'Keep playing. This one finds you.',
  hiddenLabel: 'Hidden badge, keep playing',
  showTheGroup: 'Show the group',
  startASet: 'Start a set',
  pin: 'Pin to my name',
  pinnedOnName: 'On your name',
  pinnedOnNameHint: 'On your name. Press again to unpin.',
  goFor: (metal: string) => `Go for ${metal}`,
  closeMore: (remaining: number, metal: string) =>
    remaining === 1 ? `1 more turns it ${metal}.` : `${remaining} more turns it ${metal}.`,
  closeMoreFirst: (remaining: number) =>
    remaining === 1 ? '1 more and it’s yours.' : `${remaining} more and it’s yours.`,
  closeSeconds: (remaining: number, metal: string) =>
    remaining === 1 ? `1 second turns it ${metal}.` : `${remaining} seconds turn it ${metal}.`,
  closeSecondsFirst: (remaining: number) =>
    remaining === 1 ? '1 second and it’s yours.' : `${remaining} seconds and it’s yours.`,
  closeMetres: (amount: string, metal: string) => `${amount} turns it ${metal}.`,
  closeMetresFirst: (amount: string) => `${amount} and it’s yours.`,
  closeDays: (remaining: number, metal: string) =>
    remaining === 1 ? `1 day turns it ${metal}.` : `${remaining} days turn it ${metal}.`,
  closeDaysFirst: (remaining: number) =>
    remaining === 1 ? '1 day and it’s yours.' : `${remaining} days and it’s yours.`,
  alreadyDone: (best: string) => `You’ve already done ${best}.`,
  alreadyHeld: (best: string) => `You’ve already held ${best}.`,
  alreadyWalked: (best: string) => `You’ve already walked ${best}.`,
  alreadyDays: (best: number) => `You’re already ${best} days in.`,
  closeCounted: (remaining: number, noun: string, metal: string | null) => {
    const amount = `${remaining} more ${remaining === 1 ? noun : plural(noun)}`;
    return metal ? `${amount} to ${metal}.` : `${amount} and it’s yours.`;
  },
  alreadyCounted: (best: number, noun: string) =>
    `You’re at ${best} ${best === 1 ? noun : plural(noun)}.`,
  beatYour: (best: string) => `Beat your ${best}.`,
  oneMoreBest: 'One more is a new best.',
  anyMoreBest: 'Any more is a new best.',
  dayKeepGoing: (day: number) => `Day ${day}. Keep it going.`,
  levelAtDays: (level: string, days: number) => `${level} is at ${days} days.`,
  firstMark: 'Set your first mark.',
  levelAt: (level: string, amount: string) => `${level} is at ${amount}.`,
  rarityNext: (percent: string, metal: string) => `Only ${percent} have ${metal}`,
  rarityNextPlain: (percent: string, metal: string) => `${percent} have ${metal}`,
  rarityOwn: (percent: string) => `Only ${percent} have it`,
  rarityOwnPlain: (percent: string) => `${percent} have it`,
  nobodyHasMetal: (metal: string) => `Nobody has ${metal} yet`,
  nobodyHasIt: 'Nobody has it yet',
  detailFailedTitle: 'That badge didn’t load.',
  startSetFallback: 'Opens Today so you can start a set.',
} as const;

export const BOOK_QUERY_KEY = ['badges', 'book'] as const;

export const MATCHES_QUERY_KEY = ['matches'] as const;

export function detailQueryKey(badgeId: string): readonly ['badges', 'detail', string] {
  return ['badges', 'detail', badgeId];
}

function plural(noun: string): string {
  return noun === 'day moved' ? 'days moved' : `${noun}s`;
}
