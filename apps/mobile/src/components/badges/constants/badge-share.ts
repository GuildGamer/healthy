import type { BadgeGroup } from '@product/contract';

/** Picture units. App layout multiplies by `width / 540`. */
export const BADGE_SHARE_PICTURE_WIDTH = 540;

export const BADGE_SHARE_CHAT_WIDTH = 270;
export const BADGE_SHARE_CHAT_HEIGHT = 337.5;
export const BADGE_SHARE_TALL_WIDTH = 270;
export const BADGE_SHARE_TALL_HEIGHT = 480;

export const BADGE_SHARE_INK = '#FFFFFF';
export const BADGE_SHARE_GOLD_INK = '#0B1220';
export const BADGE_SHARE_CARD_PAGE = '#0B1220';

export const BADGE_SHARE_COPY = {
  beatThat: 'Think you can beat that?',
  earned: 'Earned',
  owner: 'Owner',
  won: 'Won',
  once: 'Once',
  times: (count: number) => `${count} times`,
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  streak: 'Streak',
  contest: 'Contest',
  hidden: 'Hidden',
  limited: 'Limited',
  bestSet: 'Best set',
  bestHold: 'Best hold',
  bestWalk: 'Best walk',
  bestRun: 'Best run',
  bestStreak: 'Best streak',
  daysMoved: 'Days moved',
  bestDays: 'Best days',
  weeksLine: (amount: string, level: string) => `${amount} weeks in a row. ${level} unlocked.`,
  daysMovedLine: (amount: string, level: string) => `${amount} days moved. ${level} unlocked.`,
  bestDaysLine: (amount: string, level: string) => `${amount} best days. ${level} unlocked.`,
  unlocked: (level: string) => `${level} unlocked.`,
  repsLine: (amount: string, level: string) => `${amount} in one set. ${level} unlocked.`,
  secondsLine: (amount: string, level: string) => `${amount} in one hold. ${level} unlocked.`,
  metresLine: (amount: string, level: string) => `${amount} in one walk. ${level} unlocked.`,
  daysLine: (amount: string, level: string) => `${amount} days straight. ${level} unlocked.`,
} as const;

/** Lines written for sharing. Ladder badges use the unit lines instead. */
export const BADGE_SHARE_LINE_BY_ID: Readonly<Record<string, string>> = {
  champion: 'Top of the board.',
  comeback: 'Last at halfway. Won anyway.',
  photo_finish: 'Won by a hair.',
  fastest_set: 'Fastest set in the contest.',
  best_set: 'Biggest set in the contest.',
  biggest_day: 'Biggest day of the contest.',
  iron_week: 'Seven days. Played every one.',
  squad_up: 'I hosted. Five or more finished.',
  early_bird: 'Ten sets before the city woke.',
  after_dark: 'Ten sets after dark.',
  giant_slayer: 'They had double my best. I won.',
  last_minute: 'Took first in the final hour.',
};

export const BADGE_SHARE_STORY_IDS: ReadonlySet<string> = new Set([
  'year_one',
  'run_it_back',
  'perfect_week',
  'double_up',
]);

export type BadgeSharePaletteKey = BadgeGroup | 'long_way_round' | 'gold';

export interface BadgeShareUnlockColours {
  background: string;
  rays: string;
}

export interface BadgeShareCardColours {
  panel: string;
  bands: string;
}

export const BADGE_SHARE_UNLOCK_COLOURS: Readonly<
  Record<BadgeSharePaletteKey, BadgeShareUnlockColours>
> = {
  strength: { background: '#3A2A86', rays: '#4A37A6' },
  long_way_round: { background: '#14602F', rays: '#1A7039' },
  runs: { background: '#8A3F0A', rays: '#A04D10' },
  contests: { background: '#143C86', rays: '#1C4C9F' },
  hidden: { background: '#7A1B4E', rays: '#91265F' },
  limited: { background: '#0B5C54', rays: '#0F6E65' },
  gold: { background: '#F2A51C', rays: '#FFBE36' },
};

export const BADGE_SHARE_CARD_COLOURS: Readonly<
  Record<Exclude<BadgeSharePaletteKey, 'gold'>, BadgeShareCardColours>
> = {
  strength: { panel: '#5B40C8', bands: '#6B52D6' },
  long_way_round: { panel: '#17703A', bands: '#24803F' },
  runs: { panel: '#A9500F', bands: '#BA6120' },
  contests: { panel: '#1B56BC', bands: '#2C68CF' },
  hidden: { panel: '#A02C6B', bands: '#B13D7C' },
  limited: { panel: '#0E7067', bands: '#188077' },
};

export type BadgeShareFrame = 'bronze' | 'silver' | 'gold' | 'contest' | 'hidden' | 'limited';

export const BADGE_SHARE_FRAME_STOPS: Readonly<
  Record<BadgeShareFrame, readonly [string, string, string, string]>
> = {
  bronze: ['#F6CFA8', '#D48A4E', '#96542A', '#E8AE7C'],
  silver: ['#FFFFFF', '#C9D1DC', '#8E99A8', '#E6EBF2'],
  gold: ['#FFF0B8', '#FFC93C', '#D98A0E', '#FFDD78'],
  contest: ['#BBD6FF', '#4C90FF', '#1D55B4', '#8DB9FF'],
  hidden: ['#FFD0E6', '#EE5CA6', '#A32C6B', '#FFA3CE'],
  limited: ['#B4F3EA', '#1FC2AF', '#0C7468', '#7FE3D6'],
};

export const BADGE_SHARE_CHIP_FILL = {
  bronze: '#F0B98A',
  gold: '#FFD45C',
  other: '#E9EDF2',
} as const;

export const BADGE_SHARE_UNLOCK_LAYOUT = {
  tall: {
    width: 540,
    height: 960,
    raysX: 270,
    raysY: 364,
    badgeWidth: 500,
    badgeTilt: '-5deg',
    nameTopTwo: 626,
    nameTopOne: 648,
    nameSizeTwo: 66,
    nameLineTwo: 62,
    nameSizeOne: 78,
    nameLineOne: 73,
    nameMaxWidth: 476,
    lineSize: 25,
    lineHeight: 32,
    lineGap: 12,
    wordmarkHeight: 28,
    wordmarkGap: 14,
    sparkles: [
      { x: 74, y: 172, r: 26 },
      { x: 478, y: 216, r: 18 },
      { x: 494, y: 536, r: 28 },
      { x: 52, y: 536, r: 15 },
    ],
  },
  chat: {
    width: 540,
    height: 675,
    raysX: 270,
    raysY: 252,
    badgeWidth: 372,
    badgeTilt: '-5deg',
    nameTopTwo: 462,
    nameTopOne: 462,
    nameSizeTwo: 50,
    nameLineTwo: 47,
    nameSizeOne: 50,
    nameLineOne: 47,
    nameMaxWidth: 476,
    lineSize: 25,
    lineHeight: 32,
    lineGap: 12,
    wordmarkHeight: 28,
    wordmarkGap: 14,
    sparkles: [
      { x: 70, y: 110, r: 22 },
      { x: 470, y: 130, r: 16 },
      { x: 484, y: 366, r: 24 },
      { x: 62, y: 372, r: 13 },
    ],
  },
} as const;

export const BADGE_SHARE_CARD_LAYOUT = {
  tall: {
    width: 540,
    height: 960,
    cardLeft: 52,
    cardTop: 98,
    cardScale: 1,
    beatTop: 756,
    beatSize: 26,
    beatLine: 32,
    wordmarkTop: 800,
    wordmarkHeight: 28,
  },
  chat: {
    width: 540,
    height: 675,
    cardLeft: 37,
    cardTop: 26,
    cardScale: 0.8,
    beatTop: 552,
    beatSize: 25,
    beatLine: 32,
    wordmarkTop: 594,
    wordmarkHeight: 28,
  },
} as const;

export const BADGE_SHARE_CARD = {
  width: 436,
  height: 626,
  frame: 12,
  radius: 36,
  panelWidth: 412,
  panelHeight: 602,
  panelRadius: 26,
  tilt: '-3.5deg',
  nameLeft: 24,
  nameTop: 20,
  nameSize: 30,
  nameLine: 36,
  chipRight: 20,
  chipTop: 24,
  chipHeight: 30,
  chipPad: 13,
  chipSize: 16,
  badgeWidth: 340,
  badgeLeft: 36,
  badgeTop: 74,
  lineLeft: 24,
  lineTop: 452,
  lineSize: 24,
  lineHeight: 30,
  ruleTop: 498,
  ruleHeight: 2,
  statsGap: 16,
  statLabelSize: 17,
  statLabelLine: 22,
  statValueSize: 26,
  statValueLine: 30,
} as const;

export const BADGE_SHARE_RAY_COUNT = 18;
export const BADGE_SHARE_RAY_SWEEP = 10;
export const BADGE_SHARE_RAY_START = 10;
