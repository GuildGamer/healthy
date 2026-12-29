/** The podium everyone sees, whatever their own place. */
export const BOARD_TOP_COUNT = 3;

/** The list runs unbroken to here; further down it skips to the people around you. */
export const BOARD_LIST_END = 10;

export const BOARD_COPY = {
  title: 'This week',
  you: 'You',
  resets: 'Resets Monday',
  joinLine: 'Finish one challenge to join this week’s board.',
  hiddenLine: 'Nobody sees your name or points. They still count for you.',
  showMe: 'Show me on the board',
  points: 'pts',
  upToday: (places: number) => `Up ${places} today`,
  downToday: (places: number) => `Down ${places} today`,
  noPlace: '–',
  emptyTitle: 'Nobody’s on the board yet',
  emptyBody: 'Finish a challenge and you’ll be first this week.',
  failedTitle: 'The board didn’t load.',
  failedBody: 'Check your connection and try again.',
  tryAgain: 'Try again',
  howItWorks: 'How the board works',
  gotIt: 'Got it',
  hiddenMeta: 'You’re hidden from the board',
  unrankedMeta: 'Finish one challenge to join',
  firstMeta: 'Top of the board this week',
} as const;
