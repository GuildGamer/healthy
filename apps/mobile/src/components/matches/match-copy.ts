import { MATCH_PARTICIPANT_CAP, type MatchScoringMode } from '@product/contract/match-board';
import type { WalkPhase } from '@/components/challenges/walk-session-copy';
import { formatDuration } from '@/lib/geo-session';

/**
 * How the host chooses to win. Plain language, never the enum name — the card
 * above the rows is what stops three options reading as configuration.
 */
export const MATCH_MODE_LABEL: Record<MatchScoringMode, string> = {
  best_single: 'Best set',
  cumulative_total: 'Total',
  days_completed: 'Streak',
};

export const GROUPS_COPY = {
  live: 'Live',
  doneTodayHint: 'Done today lit up',
  pastGroups: 'Past groups',
  verifyClip: 'Got a code? Verify a clip',
  todayCount: (done: number, total: number) => `${done} of ${total} today`,
  loadFailedTitle: 'Your groups didn’t load.',
  loadFailedBody: 'Check your connection and try again.',
  tryAgain: 'Try again',
  emptyTitle: 'Challenge your friends.',
  emptyBody: 'Camera counts the reps. One link. Whoever does the most wins.',
  emptySteps: [
    { title: 'Pick how you win', hint: 'Best set, total, or streak' },
    { title: 'Send one link', hint: `Up to ${MATCH_PARTICIPANT_CAP} people` },
    { title: 'Play it out', hint: 'Then run it back' },
  ],
  startGroup: 'Start a contest',
  cancelled: 'cancelled',
  noPlace: '–',
} as const;

export const CREATE_COPY = {
  title: 'Start a group',
  howYouWin: 'How you win',
  activity: 'Activity',
  howLong: 'How long',
  whosIn: 'Who’s in',
  newGroupByLink: 'New group, by link',
  contestTitle: 'Contest name',
  contestTitlePlaceholder: 'Acme March challenge',
  note: `Up to ${MATCH_PARTICIPANT_CAP} people. Joining a group is free. Others only see your name and score.`,
  cta: 'Start and share link',
  ctaSeated: 'Start group',
  failed: 'Couldn’t start the group. Check your connection and try again.',
  /** Create sent a crew the host cannot spend (gone or not theirs). */
  crewGone: 'That crew is gone. Start again without it, or pick another.',
  done: 'Done',
  howYouWinTitle: 'How do you want to win?',
  activityTitle: 'What counts?',
  howLongTitle: 'How long does it run?',
  whosInTitle: 'Who’s in?',
  newGroup: 'New group',
  newGroupHint: 'Send a link to anyone',
  peopleSection: 'People you’ve competed with',
  crewsSection: 'Saved crews',
  crewHint: (people: number) => `${people} people`,
  crewRenameHint: 'Hold to rename',
  showAll: (count: number) => `Show all ${count}`,
  showFewer: 'Show fewer',
  peoplePicked: (count: number) => (count === 1 ? '1 person' : `${count} people`),
  peopleAndCrew: (people: number, crew: string) =>
    people > 0 ? `${crew} + ${people === 1 ? '1 person' : `${people} people`}` : crew,
  crewNote:
    'Selected people get one notification and only play once they open it. You can still share the link.',
  renameCrewTitle: 'Rename crew',
  renameCrewPlaceholder: 'Crew name',
  renameCrewSave: 'Save name',
  today: 'Today',
  todayHint: 'Ends at midnight',
  week: '7 days',
  month: '30 days',
  other: 'Other',
  otherHint: 'Up to a year',
  fewerDays: 'Fewer days',
  moreDays: 'More days',
  daysUnit: 'days',
  streakNeedsTwo: 'A streak needs two days or more',
} as const;

export const BOARD_COPY = {
  doneToday: 'Done today',
  notYetToday: 'Not yet today',
  cheerAction: (name: string) => `Cheer ${name}`,
  nudgeAction: (name: string) => `Nudge ${name}`,
  ended: 'Ended',
  cancelled: 'Cancelled',
  holdTheTop: (time: string) => `${time} to hold the top spot`,
  beatInOneSet: (score: string) => `Beat ${score} in one set to take the lead`,
  beatInOneHold: (score: string) => `Beat ${score} in one hold to take the lead`,
  moreToLead: (amount: string) => `${amount} to take the lead`,
  duelLevel: 'You’re level',
  duelYouLead: (gap: string) => `You’re ${gap} ahead`,
  duelTheyLead: (name: string, gap: string) => `${name} is ${gap} ahead`,
  standings: 'Standings',
  you: 'You',
  invited: 'Invited',
  host: 'Host',
  shareLink: 'Share link',
  more: 'More options',
  cancelGroup: 'Cancel group',
  leaveGroup: 'Leave group',
  close: 'Close',
  cancelConfirmTitle: 'Cancel this group?',
  cancelConfirmBody: 'The contest stops. Scores already logged stay on the board.',
  leaveConfirmTitle: 'Leave this group?',
  leaveConfirmBody: 'Your scores leave with you, and you can only come back by link.',
  keep: 'Keep it',
  cancelFailed: 'Couldn’t cancel this group. Try again.',
  leaveFailed: 'Couldn’t take you out of this group. Try again.',
  loadFailedTitle: 'This group didn’t load.',
  waitingTitle: (groupNoun: string) => `Your ${groupNoun} group`,
  waitingBody: (rule: string) =>
    `${rule} Nobody has joined yet. Send the link and the board fills as they go.`,
  /** Two-person group with no host-written name. */
  versusTitle: (other: string) => `You vs ${other}`,
  /** Larger unnamed group: "You, Ada, Tunde +2". */
  withOthersTitle: (othersLabel: string) => `You, ${othersLabel}`,
  groupBest: 'Group best',
  groupBestTied: 'Tied',
  noScoreYet: 'No score yet',
  yourDays: 'Your days',
  verifyClip: 'Got a code? Verify a clip',
  proofToday: 'Proof today',
  proofAllDays: 'Proof clips',
  memberAttempts: 'Sets',
  memberAttemptsEmpty: 'No sets yet in this contest.',
  memberActivityFailed: 'Their sets didn’t load.',
  /** Standing row → their sets in this contest. */
  openMemberSetsHint: 'Opens their sets in this contest',
  seats: (count: number) => `${count} of ${MATCH_PARTICIPANT_CAP}`,
  cancelledBody: 'This group was cancelled. Scores logged before then stay here.',
  seeResult: 'See the result',
  cheered: (name: string) => `You cheered ${name}`,
  cheeredAt: (name: string, time: string) => `You cheered ${name} at ${time}`,
  nudgedAt: (time: string) => `Nudged at ${time}. Again tomorrow.`,
  reactionFailed: 'That didn’t send. Try again.',
  nudgeTitle: (name: string) => `Nudge ${name}?`,
  nudgeNote: (name: string) => `This is what ${name} gets. One nudge per person a day.`,
  nudgeSend: 'Send nudge',
  pushApp: 'Beatset',
} as const;

export const JOIN_COPY = {
  invitedYou: (host: string) => `${host} invited you`,
  joined: (count: number) => `${count} of ${MATCH_PARTICIPANT_CAP} joined`,
  join: (host: string) => `Join ${host}’s group`,
  notNow: 'Not now',
  joinFailed: 'Couldn’t add you to this group. Try again.',
  endedTitle: 'This group has ended.',
  fullTitle: 'This group is full.',
  startOwn: (host: string) => `Start your own and send ${host} the link.`,
  startOwnCta: 'Start a group',
  invalidTitle: 'This link doesn’t work.',
  invalidBody: 'It may have been cancelled. Ask for a new one.',
  goToday: 'Go to Today',
} as const;

/** Titles people earn in a contest. Words, never drawn as a badge. */
export const ACCOLADE_COPY = {
  titles: {
    comeback: 'Comeback King',
    photo_finish: 'Photo finish',
    fastest_set: 'Fastest set',
    best_set: 'Set beast',
    biggest_day: 'Day crusher',
    first_score: 'First blood',
  },
  climbed: (from: string, to: string) => `${from} to ${to}`,
  inOneGo: 'in one go',
  inOneDay: 'in one day',
  fast: (count: string, seconds: string) => `${count} in ${seconds}s`,
  inSeconds: (seconds: string) => `in ${seconds} seconds`,
  openedTheBoard: 'opened the board',
  first: 'First',
  onTheBoard: 'on the board',
  sameScore: 'same score, second by a moment',
  sameScoreLine: 'Same score. Second by a moment.',
} as const;

const PODIUM_COUNT_WORDS: Readonly<Record<number, string>> = {
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
};

/** A week inside a longer contest: the race for points, and your own number. */
export const WEEK_COPY = {
  weekOf: (week: number, count: number) => `Week ${week} of ${count}`,
  week: (week: number) => `Week ${week}`,
  weeksLeft: (count: number) => (count === 1 ? '1 week left' : `${count} weeks left`),
  firstSet: 'Your first set gets today’s point',
  moreForPoint: (more: string) => `${more} for today’s point`,
  moreForPointShort: (left: string) => `${left} more for today’s point.`,
  fromPoint: (amount: string) => `${amount} from today’s point.`,
  pointIn: (left: string) => `Point in. ${left} more for two.`,
  onePointIn: 'Point in for today.',
  bothIn: 'Both points in for today.',
  getPoint: 'Get the point',
  getSecond: 'Get the second point',
  youTook: (week: number) => `You took\nweek ${week}.`,
  theyTook: (name: string, week: number) => `${name} took\nweek ${week}.`,
  offTop: (gap: string) => `${gap}\noff.`,
  pointsThisWeek: (score: string) => `${score} this week`,
  pointsOutOf: (score: string, max: number) => `${score} out of ${max}`,
  yourNumber: (week: number, amount: string) => `Your number for week ${week} is ${amount} a day`,
  startWeek: (week: number) => `Start week ${week}`,
  shareLine: (place: string, week: number, group: string) =>
    `I came ${place} in week ${week} of ${group} on Beatset.`,
  won: (week: number) => `Won week ${week}`,
  placeIn: (place: string, week: number) => `${place} in week ${week}`,
  points: (count: number) => (count === 1 ? '1 point' : `${count} points`),
  cardWon: (week: number) => `Won\nweek ${week}.`,
  cardPlace: (place: string, week: number) => `${place} in\nweek ${week}.`,
  cardMany: (count: number) => `${PODIUM_COUNT_WORDS[count] ?? count}\npodiums.`,
  sharePodiums: (count: number, group: string) =>
    `I was on the podium in ${count} weeks of ${group} on Beatset.`,
  shareWon: (week: number, group: string) => `I won week ${week} of ${group} on Beatset.`,
} as const;

export const RESULT_COPY = {
  youTook: 'You took it.',
  theyTook: (name: string) => `${name} took it.`,
  byGap: (gap: string) => `By ${gap}.`,
  withScore: (score: string) => `${score}.`,
  levelButFirst: 'Level on score, but there first.',
  nobodyWon: 'Nobody\nscored.',
  nobodyDetail: 'The top spot is still open.',
  wonBy: (gap: string) => `Won it\nby ${gap}.`,
  wonIt: 'Won it.',
  theTop: 'the top',
  placeTarget: (place: string) => `${place} place`,
  offTarget: (gap: string, target: string) => `${gap} off\n${target}.`,
  levelWithTarget: (target: string) => `Level with\n${target}.`,
  inDays: (score: string, days: string) => `${score} in ${days}`,
  inOneGo: (score: string) => `${score} in one go`,
  daysOf: (days: number, total: number) => `${days} of ${total} ${total === 1 ? 'day' : 'days'}`,
  ahead: (gap: string) => `${gap} ahead`,
  behind: (gap: string) => `${gap} behind`,
  level: 'Level',
  aheadOf: (gap: string, name: string) => `${gap} ahead of ${name}.`,
  earnedOne: 'You earned a badge',
  earnedTwo: 'You earned two badges',
  badgePair: (first: string, second: string) => `${first}\nand ${second}`,
  wonByEveryDay: (gap: string, days: string) => `You won by ${gap} and played all ${days}.`,
  wonEveryDay: (days: string) => `You won and played all ${days}.`,
  everyDay: (days: string, place: string, score: string) =>
    `You played all ${days}\nand came ${place} with ${score}.`,
  seeHowYouDid: 'See how you did',
  seeWhatYouWon: 'See what you won',
  seeEveryone: 'See everyone',
  finalBoard: 'Final board',
  step: (step: number, total: number) => `Step ${step} of ${total}`,
  runItBack: 'Run it back',
  saveCrewForNext: 'Save this crew for next time',
  crewSaved: 'Crew saved',
  shareResult: 'Share your result',
  shareTitle: 'Share',
  shareCard: 'Share this card',
  swipeCards: 'Swipe to pick a card',
  cardOf: (card: string, index: number, total: number) => `${card}, card ${index} of ${total}`,
  yourPlaceCard: (place: string) => `You came ${place}`,
  justUsTwo: (activity: string) => `${activity}, just us two`,
  shareBadge: 'Share your badge',
  close: 'Close',
  sameAgain: 'Same again?',
  startIt: 'Start it',
  changeSomething: 'Change something',
  runItBackFailed: 'Couldn’t start it again. Try again.',
  crewSaveFailed: 'Couldn’t save that crew. Try again.',
  shareFailed: 'Couldn’t make that image. Try again.',
} as const;

/**
 * The board counts whole minutes, so a thirty second lap would round to zero
 * and read as a bug. Saying the floor up front beats logging nothing.
 */
export const MATCH_WALK_MIN_SECONDS = 60;
export const MATCH_WALK_TITLE = 'Walk';
export const MATCH_WALK_START = 'Start walk';
export const MATCH_WALK_STOP = 'Stop';
export const MATCH_WALK_PAUSE = 'Pause';
export const MATCH_WALK_RESUME_LIVE = 'Resume';
export const MATCH_WALK_LOG = 'Add to the board';
export const MATCH_WALK_RESUME = 'Keep walking';
export const MATCH_WALK_TOO_SHORT =
  'A walk has to run a minute before it counts. Keep going and stop again.';
export const MATCH_WALK_FAILED = 'Couldn’t add that walk. Try again.';

/** The floor, said while there is still time to walk past it. */
const MATCH_WALK_MIN_READOUT = formatDuration(MATCH_WALK_MIN_SECONDS);

/**
 * The challenge walk borrows its wording from a goal it has to reach. A
 * contest walk has none — you bank whatever you do — so the card says what is
 * being counted rather than how far off the finish is.
 *
 * The one exception is the floor: a walk under a minute scores nothing, and
 * finding that out only after stopping is how a real walk gets thrown away.
 * So the card names the floor until the walker is past it.
 */
export function matchWalkStatus({
  phase,
  autoPaused,
  userPaused = false,
  countsYet,
  saving,
  tooShort,
}: {
  phase: WalkPhase;
  autoPaused: boolean;
  /** Walker tapped Pause — movement alone will not restart the clock. */
  userPaused?: boolean;
  /** Whether the clock has already passed the floor. */
  countsYet: boolean;
  saving: boolean;
  tooShort: boolean;
}): { eyebrow: string; meta: string } {
  if (phase === 'idle') {
    return {
      eyebrow: 'Ready',
      meta: `Walks count from ${MATCH_WALK_MIN_READOUT}. Stop and yours goes on the board.`,
    };
  }

  if (phase === 'recording') {
    if (userPaused) {
      return {
        eyebrow: 'Paused',
        meta: 'Paused. Resume when you are ready to keep walking.',
      };
    }

    if (autoPaused) {
      return {
        eyebrow: 'Paused',
        meta: 'Paused while you stand still. Walk on and the clock picks up.',
      };
    }

    return countsYet
      ? { eyebrow: 'Walking', meta: 'Stop now and these minutes go on the board.' }
      : {
          eyebrow: 'Walking',
          meta: `Nothing counts until ${MATCH_WALK_MIN_READOUT}. Keep going.`,
        };
  }

  if (saving) {
    return { eyebrow: 'Adding', meta: 'Putting this walk on the board.' };
  }

  if (tooShort) {
    return { eyebrow: 'Too short', meta: MATCH_WALK_TOO_SHORT };
  }

  return { eyebrow: 'Walk done', meta: 'Add it to the board below.' };
}
