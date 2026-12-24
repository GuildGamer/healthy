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
  sheetPage: (page: number, total: number) => `${page} of ${total}`,
  thisMonth: 'This month',
  strength: 'Strength',
  runs: 'Runs',
  contests: 'Contests',
  hidden: 'Hidden',
  limited: 'Limited',
  daysLeft: (days: number) => (days === 1 ? '1 day left' : `${days} days left`),
  groupCount: (earned: number, total: number) => `${earned} of ${total}`,
  earned: 'Earned',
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
  unpin: 'Unpin from my name',
  howToEarnCamera: 'Unbroken, in one set, counted by the camera',
  howToEarnWalk: 'One walk, measured by the phone',
  best: (value: string) => `Best ${value}`,
  moreFor: (remaining: string, unit: string, level: string) =>
    `more ${unit} for ${level}`,
  ofMembers: 'of members have this one',
  watchClip: 'watch the clip',
  theSet: 'The set',
  yourBest: (summary: string) => `Your best: ${summary}`,
  detailFailedTitle: 'That badge didn’t load.',
  startSetFallback: 'Opens Today so you can start a set.',
} as const;

export const BOOK_QUERY_KEY = ['badges', 'book'] as const;

export const MATCHES_QUERY_KEY = ['matches'] as const;

export function detailQueryKey(badgeId: string): readonly ['badges', 'detail', string] {
  return ['badges', 'detail', badgeId];
}
