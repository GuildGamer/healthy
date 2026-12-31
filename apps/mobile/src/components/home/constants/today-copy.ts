import type { MatchMetric } from '@product/client';
import type { DeckCardTag } from '../types/today-deck';

export const DECK_TAG_LABEL: Record<DeckCardTag, string> = {
  extra: 'Extra',
  week: 'This week',
  month: 'This month',
};

export const TODAY_COPY = {
  membershipLine: 'Members win by finishing everything.',
  membershipLink: 'See membership',
  dayDoneTitle: 'That’s the day.',
  pointsTodayLabel: 'points today',
  rankLabel: 'this week',
  tomorrowLabel: 'For tomorrow',
  shareDay: 'Share the day',
  emptySentence: 'Nothing on today yet.',
  emptyTitle: 'Do a set. Then dare someone.',
  emptyBody: 'The camera counts. Then send the score and see who can beat it.',
  emptyAction: 'Do a set',
  emptySeeAll: 'See all challenges',
  startGroupTitle: 'Think you can beat your friends?',
  startGroupBody: 'One link. Camera counts the reps. Whoever does the most wins.',
  startGroupAction: 'Start a group',
  errorTitle: 'Today didn’t load.',
  errorBody: 'Your progress is safe. Check your connection and try again.',
  errorAction: 'Try again',
  notYetToday: 'Not yet today',
  lastReading: 'Last reading',
  you: 'You',
  photoNeeded: 'One photo today',
  photoCheckWaiting: 'A photo check is waiting',
  groupEyebrow: 'Group',
  groupOpenBoard: 'See the board',
  groupBestIs: (name: string, score: string) => `${name}'s best is ${score}.`,
  groupHoldIs: (name: string, score: string) => `${name}'s hold is ${score}.`,
  groupBehind: (gap: string, name: string) => `${gap} behind ${name}.`,
  groupShowedUp: (name: string) => `${name} showed up today. Your turn.`,
  groupTied: (name: string, score: string) => `Tied with ${name} at ${score}.`,
  groupLead: (name: string, gap: string) => `${name} is ${gap} behind you.`,
  groupEndsTonight: "Ends tonight. You're top.",
  groupPass: (name: string) => `Pass ${name}`,
  groupCloseGap: 'Close the gap',
  groupShowUp: 'Show up today',
  groupBreakTie: 'Break the tie',
  groupAddLead: 'Add to your lead',
  groupLockIn: 'Lock it in',
  groupNudge: (name: string) => `Nudge ${name}`,
} as const;

/** What a group member's move means, said the way the board would. */
export const GROUP_MOVE_ACTIVITY: Record<MatchMetric | 'days_completed', string> = {
  days_completed: 'showed up today',
  pushups: 'did a set',
  walk: 'logged a walk',
  squats: 'did a set',
  plank: 'held a plank',
  jumping_jacks: 'did a set',
  burpees: 'did a set',
  sit_ups: 'did a set',
  mountain_climbers: 'did a set',
  lunges: 'did a set',
};

/** The cards a finished day goes out as. */
export const DAY_CARD_COPY = {
  weeksRunning: 'weeks running',
  doneToday: 'done today',
  thatsTheDay: TODAY_COPY.dayDoneTitle,
  dayCleared: 'Day cleared.',
  nothingLeft: 'Nothing left.',
  tally: (done: number, total: number, weekday: string) => `${done} of ${total} done, ${weekday}`,
  burst: ['Day', 'done'],
} as const;
