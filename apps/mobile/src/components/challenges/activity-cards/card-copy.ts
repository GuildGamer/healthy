/** The dare under each headline. Short enough to stay on one line. */
export const FRONT_PAGE_LINES = {
  'push-ups': ['Told you so.', 'Arms noticed.', 'The floor lost.'],
  squats: ['Told you so.', 'Legs noticed.', 'Chairs are out.'],
  'jumping jacks': ['Told you so.', 'Mostly airborne.', 'Neighbours up.'],
  burpees: ['On purpose.', 'Still standing.', 'Ask me later.'],
  'sit-ups': ['Told you so.', 'Abs noticed.', 'Up every time.'],
  'mountain climbers': ['No mountain.', 'Still climbing.', 'Told you so.'],
  lunges: ['Told you so.', 'Knees noticed.', 'Step by step.'],
  plank: ['Floor is fine.', 'Never blinked.', 'Did not move.'],
  walk: ['Made it back.', 'Went outside.', 'Feet did it.'],
  gym: ['On purpose.', 'Showed up.', 'No excuses.'],
  any: ['Told you so.'],
} as const satisfies Record<string, readonly [string, ...string[]]>;

export type FrontPageBeat = keyof typeof FRONT_PAGE_LINES;

export const ACTIVITY_CARD_COPY = {
  names: { ticket: 'Ticket', stickers: 'Stickers', frontPage: 'Front page' },
  /** The unit a hold is stored in; the card shows it as a time. */
  holdUnit: 'seconds',
  plank: 'plank',
  inAPlank: 'in a plank.',
  sentence: (what: string) => `${what}.`,
  out: (minutes: string) => `${minutes} out.`,
  oldNews: (old: string) => `${old} is old news.`,
  admits: 'Admits one challenger',
  newBest: (old: string) => `New best. It was ${old}.`,
  beatThat: ['Beat', 'that'],
  best: ['New', 'best'],
  nice: ['Nice', 'one'],
  route: 'The route you walked',
  spoken: (value: string, what: string) => `${value} ${what}`,
} as const;
