export const BOOK_COPY = {
  title: 'Sticker book',
  backToYou: 'You',
  ofTotal: (earned: number, total: number) => `${earned} of ${total}`,
  rarest: (name: string, heldBy: string | null) =>
    heldBy ? `your rarest is ${name}, held by ${heldBy}` : `your rarest is ${name}`,
  thisMonth: 'This month',
  firsts: 'Firsts',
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
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  ofNext: (best: number, next: number) => `${best} of ${next}`,
  times: (count: number) => `×${count}`,
  emptyLead: 'The first four are waiting.',
  loadFailedTitle: 'Your sticker book didn’t load.',
  loadFailedBody: 'Check your connection and try again.',
  tryAgain: 'Try again',
  hiddenTitle: 'Hidden sticker',
  hiddenBody: 'Keep playing. This one finds you.',
  hiddenLabel: 'Hidden sticker, keep playing',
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
  detailFailedTitle: 'That sticker didn’t load.',
  startSetFallback: 'Opens Today so you can start a set.',
} as const;

export const BOOK_QUERY_KEY = ['stickers', 'book'] as const;

export function detailQueryKey(stickerId: string): readonly ['stickers', 'detail', string] {
  return ['stickers', 'detail', stickerId];
}
