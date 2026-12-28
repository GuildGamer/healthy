import { oc } from '@orpc/contract';
import { z } from 'zod';
import { deviceMetricSchema } from './challenge-capture.js';
import { matchMetricSchema } from './match-board.js';

/** The badges members can earn today, in book order. Every other one is retired. */
export const BADGE_ACTIVE_IDS = [
  'on_a_run',
  'long_game',
  'toughest_rival',
  'champion',
  'iron_week',
] as const;

/** Rarity percentages stay hidden until this many members have played in the last 30 days. */
export const BADGE_RARITY_MIN_ACTIVE_MEMBERS = 1_000;

export const badgeGroupSchema = z.enum([
  'strength',
  'runs',
  'contests',
  'hidden',
  'limited',
]);

export const badgeKindSchema = z.enum(['once', 'ladder', 'repeatable', 'limited']);

export const badgeShapeSchema = z.enum(['scallop', 'blob', 'shield', 'round']);

/**
 * Fill token for the badge. Activity badges use that activity's tone;
 * runs, hidden and limited use streak amber; contest honors take
 * whichever activity the contest was (`contest`).
 */
export const badgeToneSchema = z.enum(['amber', 'strength', 'walk', 'contest']);

export const badgeArtSchema = z.enum([
  'pushups',
  'squat',
  'plank',
  'burpee',
  'mc',
  'lunge',
  'walk',
  'jj',
  'flex',
  'thumb',
  'victory',
  'sleepy',
]);

/**
 * `weeks` are in a row. `days` were in a row, for badges from before the streak
 * counted weeks. `days_moved` is every active day added up. `best_days` is days
 * on which a personal best fell.
 */
export const badgeLevelUnitSchema = z.enum([
  'reps',
  'seconds',
  'metres',
  'days',
  'weeks',
  'days_moved',
  'best_days',
]);

export const badgeMonthSchema = z.string().regex(/^\d{4}-\d{2}$/);

export const badgeIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_]*$/);

export const badgeLevelsSchema = z.object({
  unit: badgeLevelUnitSchema,
  /** Bronze, silver, gold thresholds, in `unit`. */
  thresholds: z.tuple([
    z.number().int().positive(),
    z.number().int().positive(),
    z.number().int().positive(),
  ]),
});

export const badgeDefinitionSchema = z
  .object({
    id: badgeIdSchema,
    name: z.string().min(1),
    story: z.string().min(1),
    /** Exact earn rule, shown on the detail page. */
    howToEarn: z.string().min(1),
    group: badgeGroupSchema,
    kind: badgeKindSchema,
    levels: badgeLevelsSchema.nullable(),
    /** Set when the badge is about one activity; otherwise null. */
    metric: matchMetricSchema.nullable(),
    shape: badgeShapeSchema,
    tone: badgeToneSchema,
    art: badgeArtSchema,
    hidden: z.boolean(),
    /** Calendar month a limited edition can be earned, `YYYY-MM`. */
    month: badgeMonthSchema.optional(),
  })
  .superRefine((badge, context) => {
    if (badge.kind === 'ladder' && badge.levels === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A ladder badge needs bronze, silver and gold thresholds',
        path: ['levels'],
      });
    }

    if (badge.kind !== 'ladder' && badge.levels !== null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only a ladder badge carries level thresholds',
        path: ['levels'],
      });
    }

    if (badge.kind === 'limited' && badge.month === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A limited badge needs its month',
        path: ['month'],
      });
    }

    if (badge.kind !== 'limited' && badge.month !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only a limited badge carries a month',
        path: ['month'],
      });
    }

    if (badge.hidden !== (badge.group === 'hidden')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Hidden is true only for badges in the hidden group',
        path: ['hidden'],
      });
    }
  });

export type BadgeGroup = z.infer<typeof badgeGroupSchema>;
export type BadgeKind = z.infer<typeof badgeKindSchema>;
export type BadgeShape = z.infer<typeof badgeShapeSchema>;
export type BadgeTone = z.infer<typeof badgeToneSchema>;
export type BadgeArt = z.infer<typeof badgeArtSchema>;
export type BadgeLevelUnit = z.infer<typeof badgeLevelUnitSchema>;
export type BadgeLevels = z.infer<typeof badgeLevelsSchema>;
export type BadgeDefinition = z.infer<typeof badgeDefinitionSchema>;
export type BadgeId = BadgeDefinition['id'];

const launchBadges: readonly BadgeDefinition[] = [
  {
    id: 'pushup_power',
    name: 'Push-up power',
    story: 'Chest to the floor, every one.',
    howToEarn: '40 / 75 / 100 push-ups, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [40, 75, 100] },
    metric: 'pushups',
    shape: 'scallop',
    tone: 'strength',
    art: 'pushups',
    hidden: false,
  },
  {
    id: 'leg_day',
    name: 'Leg day',
    story: 'Hips back, all the way down.',
    howToEarn: '50 / 100 / 200 squats, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [50, 100, 200] },
    metric: 'squats',
    shape: 'scallop',
    tone: 'strength',
    art: 'squat',
    hidden: false,
  },
  {
    id: 'iron_plank',
    name: 'Iron plank',
    story: "Didn't let the hips sag.",
    howToEarn: '2 min / 3 min / 5 min plank, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'seconds', thresholds: [120, 180, 300] },
    metric: 'plank',
    shape: 'shield',
    tone: 'strength',
    art: 'plank',
    hidden: false,
  },
  {
    id: 'no_breaks',
    name: 'No breaks',
    story: 'The hardest move, on repeat.',
    howToEarn: '25 / 40 / 60 burpees, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [25, 40, 60] },
    metric: 'burpees',
    shape: 'scallop',
    tone: 'strength',
    art: 'burpee',
    hidden: false,
  },
  {
    id: 'core_memory',
    name: 'Core memory',
    story: 'Curl up, lower slow.',
    howToEarn: '30 / 60 / 100 sit-ups, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [30, 60, 100] },
    metric: 'sit_ups',
    shape: 'scallop',
    tone: 'strength',
    art: 'pushups',
    hidden: false,
  },
  {
    id: 'star_jumper',
    name: 'Star jumper',
    story: 'Out, in, keep the rhythm.',
    howToEarn: '150 / 250 / 400 jumping jacks, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [150, 250, 400] },
    metric: 'jumping_jacks',
    shape: 'blob',
    tone: 'strength',
    art: 'jj',
    hidden: false,
  },
  {
    id: 'summit',
    name: 'Summit',
    story: 'Knees driving, no pause.',
    howToEarn: '100 / 150 / 200 mountain climbers, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [100, 150, 200] },
    metric: 'mountain_climbers',
    shape: 'scallop',
    tone: 'strength',
    art: 'mc',
    hidden: false,
  },
  {
    id: 'long_stride',
    name: 'Long stride',
    story: 'Left, right, all the way down.',
    howToEarn: '30 / 60 / 100 lunges, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [30, 60, 100] },
    metric: 'lunges',
    shape: 'scallop',
    tone: 'strength',
    art: 'lunge',
    hidden: false,
  },
  {
    id: 'long_way_round',
    name: 'Long way round',
    story: 'One walk, no shortcuts.',
    howToEarn: '10 km / 15 km / 21 km in one walk',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'metres', thresholds: [10_000, 15_000, 21_000] },
    metric: 'walk',
    shape: 'scallop',
    tone: 'walk',
    art: 'walk',
    hidden: false,
  },
  {
    id: 'on_a_run',
    name: 'On a run',
    story: 'Week after week after week.',
    howToEarn: 'Move 3 days a week, every week.',
    group: 'runs',
    kind: 'ladder',
    levels: { unit: 'weeks', thresholds: [8, 26, 52] },
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'long_game',
    name: 'The long game',
    story: 'It all adds up.',
    howToEarn: 'Any day you move. Breaks are fine.',
    group: 'runs',
    kind: 'ladder',
    levels: { unit: 'days_moved', thresholds: [50, 150, 365] },
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'walk',
    hidden: false,
  },
  {
    id: 'toughest_rival',
    name: 'Toughest rival',
    story: 'You, last week.',
    howToEarn: 'Beat your own best, in any activity.',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'best_days', thresholds: [20, 50, 100] },
    metric: null,
    shape: 'shield',
    tone: 'strength',
    art: 'flex',
    hidden: false,
  },
  {
    id: 'year_one',
    name: 'Year one',
    story: '365 days. Not one missed.',
    howToEarn: '365 days running',
    group: 'runs',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'scallop',
    tone: 'amber',
    art: 'flex',
    hidden: false,
  },
  {
    id: 'champion',
    name: 'Champion',
    story: 'Top spot when a contest ends.',
    howToEarn: 'Win a contest of 4 people or more.',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'shield',
    tone: 'contest',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'comeback',
    name: 'Comeback',
    story: 'Win after being last at the halfway point.',
    howToEarn: 'Win after being last at the halfway point',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'contest',
    art: 'flex',
    hidden: false,
  },
  {
    id: 'photo_finish',
    name: 'Photo finish',
    story: 'Win by the smallest margin on the board.',
    howToEarn: 'Win by the smallest margin on the board',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'contest',
    art: 'thumb',
    hidden: false,
  },
  {
    id: 'fastest_set',
    name: 'Fastest set',
    story: 'Fastest completed set in a contest.',
    howToEarn: 'Fastest completed set in a contest',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'contest',
    art: 'burpee',
    hidden: false,
  },
  {
    id: 'best_set',
    name: 'Best set',
    story: 'Highest single set in a contest.',
    howToEarn: 'Highest single set in a contest',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'contest',
    art: 'flex',
    hidden: false,
  },
  {
    id: 'biggest_day',
    name: 'Biggest day',
    story: 'Most in one day of a contest.',
    howToEarn: 'Most in one day, in a contest of 4 or more people',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'contest',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'iron_week',
    name: 'All in',
    story: 'Every day of the contest. No days off.',
    howToEarn: 'Play every single day of a contest that lasts a week or more.',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'shield',
    tone: 'contest',
    art: 'plank',
    hidden: false,
  },
  {
    id: 'squad_up',
    name: 'Squad up',
    story: 'You brought five and all five finished.',
    howToEarn: 'Host a contest that 5 or more people finish',
    group: 'contests',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'early_bird',
    name: 'Early bird',
    story: 'Ten sets before the city woke up.',
    howToEarn: '10 sets before 6:00',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'sleepy',
    hidden: true,
  },
  {
    id: 'after_dark',
    name: 'After dark',
    story: 'Ten sets after the streetlights came on.',
    howToEarn: '10 sets after 22:00',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'sleepy',
    hidden: true,
  },
  {
    id: 'giant_slayer',
    name: 'Giant slayer',
    story: 'They had double your best. You won anyway.',
    howToEarn: 'Beat someone whose best was at least twice yours, in a contest',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'flex',
    hidden: true,
  },
  {
    id: 'last_minute',
    name: 'Last-minute',
    story: 'Top spot in the final hour.',
    howToEarn: "Take first place in a contest's last 60 minutes and keep it",
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'victory',
    hidden: true,
  },
  {
    id: 'run_it_back',
    name: 'Run it back',
    story: 'Same rival, different result.',
    howToEarn: 'Win a rematch you lost',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'victory',
    hidden: true,
  },
  {
    id: 'perfect_week',
    name: 'Perfect week',
    story: 'Every card, every day.',
    howToEarn: 'Clear the whole deck 7 days in a row',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'victory',
    hidden: true,
  },
  {
    id: 'double_up',
    name: 'Double up',
    story: 'Two personal bests, one day.',
    howToEarn: 'New personal best in two activities on the same day',
    group: 'hidden',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'flex',
    hidden: true,
  },
];

/**
 * First-year limited editions from the design catalogue. October–December 2026
 * cover the months the book preview already shows; January–December 2027 are
 * the named first-year set (`Gone · Jan 2027`).
 */
const limitedBadges = [
  limitedBadge({
    id: 'burpee_october_2026',
    name: 'Burpee October',
    howToEarn: '500 burpees in October',
    month: '2026-10',
    metric: 'burpees',
    art: 'burpee',
  }),
  limitedBadge({
    id: 'no_skip_november_2026',
    name: 'No-skip November',
    howToEarn: 'A set every day of November',
    month: '2026-11',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'december_100_2026',
    name: 'December 100',
    howToEarn: '100 push-ups in one day in December',
    month: '2026-12',
    metric: 'pushups',
    art: 'pushups',
  }),
  limitedBadge({
    id: 'fresh_start_2027',
    name: 'Fresh start',
    howToEarn: '20 sets in January',
    month: '2027-01',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'heart_work_2027',
    name: 'Heart work',
    howToEarn: 'Play 14 days in February',
    month: '2027-02',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'march_on_2027',
    name: 'March on',
    howToEarn: 'Walk 50 km in March',
    month: '2027-03',
    metric: 'walk',
    art: 'walk',
  }),
  limitedBadge({
    id: 'core_april_2027',
    name: 'Core April',
    howToEarn: '1,000 sit-ups in April',
    month: '2027-04',
    metric: 'sit_ups',
    art: 'pushups',
  }),
  limitedBadge({
    id: 'squad_may_2027',
    name: 'Squad May',
    howToEarn: 'Finish 3 contests in May',
    month: '2027-05',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'halfway_2027',
    name: 'Halfway',
    howToEarn: '30-day run ending in June',
    month: '2027-06',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'heat_check_2027',
    name: 'Heat check',
    howToEarn: 'A set every day for 10 days in July',
    month: '2027-07',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'plank_august_2027',
    name: 'Plank August',
    howToEarn: '30 minutes of plank in August',
    month: '2027-08',
    metric: 'plank',
    art: 'plank',
  }),
  limitedBadge({
    id: 'back_at_it_2027',
    name: 'Back at it',
    howToEarn: '25 sets in September',
    month: '2027-09',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'burpee_october_2027',
    name: 'Burpee October',
    howToEarn: '500 burpees in October',
    month: '2027-10',
    metric: 'burpees',
    art: 'burpee',
  }),
  limitedBadge({
    id: 'no_skip_november_2027',
    name: 'No-skip November',
    howToEarn: 'A set every day of November',
    month: '2027-11',
    metric: null,
    art: 'victory',
  }),
  limitedBadge({
    id: 'december_100_2027',
    name: 'December 100',
    howToEarn: '100 push-ups in one day in December',
    month: '2027-12',
    metric: 'pushups',
    art: 'pushups',
  }),
] as const satisfies readonly BadgeDefinition[];

function limitedBadge(input: {
  id: string;
  name: string;
  howToEarn: string;
  month: string;
  metric: BadgeDefinition['metric'];
  art: BadgeArt;
}): BadgeDefinition {
  return {
    id: input.id,
    name: input.name,
    story: input.howToEarn,
    howToEarn: input.howToEarn,
    group: 'limited',
    kind: 'limited',
    levels: null,
    metric: input.metric,
    shape: 'round',
    tone: 'amber',
    art: input.art,
    hidden: false,
    month: input.month,
  };
}

const activeIds: ReadonlySet<string> = new Set(BADGE_ACTIVE_IDS);

/** Every badge ever offered. Retired ones stay so members keep what they earned. */
export const BADGE_CATALOGUE: readonly BadgeDefinition[] = [
  ...BADGE_ACTIVE_IDS.flatMap((id) => launchBadges.filter((badge) => badge.id === id)),
  ...launchBadges.filter((badge) => !activeIds.has(badge.id)),
  ...limitedBadges,
];

const badgeById = new Map(BADGE_CATALOGUE.map((badge) => [badge.id, badge]));

export function badgeDefinitionById(id: string): BadgeDefinition | undefined {
  return badgeById.get(id);
}

/** Whether members can still earn this badge. */
export function isBadgeActive(id: string): boolean {
  return activeIds.has(id);
}

export const badgeRarityBandSchema = z.enum(['common', 'uncommon', 'rare', 'legendary']);

export const badgeRaritySchema = z.object({
  holders: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  /** Share of active members who hold this badge, 0–1. */
  share: z.number().min(0).max(1),
  band: badgeRarityBandSchema,
});

export const badgeProgressSchema = z.object({
  best: z.number().int().nonnegative(),
  /** Next threshold still open, or null when the badge (or gold) is held, or it is retired. */
  next: z.number().int().positive().nullable(),
});

export const badgeBookHiddenSlotSchema = z.object({
  hidden: z.literal(true),
  shape: badgeShapeSchema,
});

export const badgeBookEntrySchema = z.object({
  hidden: z.literal(false),
  badge: badgeDefinitionSchema,
  /** 0 when not a ladder or not yet earned; 1 bronze, 2 silver, 3 gold. */
  level: z.number().int().min(0).max(3),
  count: z.number().int().nonnegative(),
  progress: badgeProgressSchema.nullable(),
  earnedAt: z.string().datetime().nullable(),
});

export const badgeBookSlotSchema = z.discriminatedUnion('hidden', [
  badgeBookHiddenSlotSchema,
  badgeBookEntrySchema,
]);

export const badgeBookRarestSchema = z.object({
  badgeId: badgeIdSchema,
  name: z.string().min(1),
  rarity: badgeRaritySchema.nullable(),
});

export const badgesBookOutputSchema = z.object({
  earnedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().positive(),
  rarestHeld: badgeBookRarestSchema.nullable(),
  slots: z.array(badgeBookSlotSchema),
  /**
   * The badge pinned next to the member's name. Optional so older API builds
   * stay compatible; absent or null means none.
   */
  pinnedBadgeId: badgeIdSchema.nullable().optional(),
});

export const badgesDetailInputSchema = z.object({
  id: badgeIdSchema,
});

export const badgeLadderLevelSchema = z.object({
  level: z.number().int().min(1).max(3),
  threshold: z.number().int().positive(),
  earnedAt: z.string().datetime().nullable(),
});

export const badgeProofSchema = z.object({
  summary: z.string().min(1),
  proofClipId: z.string().min(1).nullable(),
});

export const badgesDetailOutputSchema = z.object({
  badge: badgeDefinitionSchema,
  ladder: z.array(badgeLadderLevelSchema),
  rarity: badgeRaritySchema.nullable(),
  /**
   * Rarity of the next ladder level. Optional so an app talking to an older
   * API still works; missing is treated as null.
   */
  nextRarity: badgeRaritySchema.nullable().optional(),
  best: z.number().int().nonnegative().nullable(),
  remaining: z.number().int().nonnegative().nullable(),
  proof: badgeProofSchema.nullable(),
  level: z.number().int().min(0).max(3),
  count: z.number().int().nonnegative(),
  earnedAt: z.string().datetime().nullable(),
});

export const badgeAwardSourceKindSchema = z.enum([
  'practice_set',
  'challenge_set',
  'match_attempt',
  'match_settled',
  'streak',
  'deck_day',
]);

export const badgePendingEventSchema = z.object({
  id: z.string().min(1),
  badgeId: badgeIdSchema,
  badge: badgeDefinitionSchema,
  level: z.number().int().min(0).max(3),
  sourceKind: badgeAwardSourceKindSchema,
  sourceId: z.string().min(1),
  proofClipId: z.string().min(1).nullable(),
  createdAt: z.string().datetime(),
  rarity: badgeRaritySchema.nullable(),
});

export const badgesPendingOutputSchema = z.object({
  events: z.array(badgePendingEventSchema),
});

export const badgesMarkSeenInputSchema = z.object({
  eventIds: z.array(z.string().min(1)).min(1).max(50),
});

export const badgesMarkSeenOutputSchema = z.object({
  seenIds: z.array(z.string().min(1)),
});

export const badgesPinInputSchema = z.object({
  badgeId: badgeIdSchema.nullable(),
});

export const badgesPinOutputSchema = z.object({
  pinnedBadgeId: badgeIdSchema.nullable(),
});

/** Whether a set just finished is a personal best, for the share card's "New PB" badge. */
export const badgesPersonalBestInputSchema = z.object({
  metric: deviceMetricSchema,
  /** The set's amount: reps, or seconds for a plank. */
  amount: z.number().int().positive(),
});

export const badgesPersonalBestOutputSchema = z.object({
  /** The best camera-counted set before this one; null when this is the first. */
  previousBest: z.number().int().nonnegative().nullable(),
  /** True when the set beats a previous best. A first-ever set is not a personal best. */
  isPersonalBest: z.boolean(),
});

export const badgesBookContract = oc
  .route({ method: 'GET', path: '/badges/book' })
  .output(badgesBookOutputSchema);

export const badgesDetailContract = oc
  .route({ method: 'GET', path: '/badges/detail' })
  .input(badgesDetailInputSchema)
  .output(badgesDetailOutputSchema);

export const badgesPendingContract = oc
  .route({ method: 'GET', path: '/badges/pending' })
  .output(badgesPendingOutputSchema);

export const badgesMarkSeenContract = oc
  .route({ method: 'POST', path: '/badges/seen' })
  .input(badgesMarkSeenInputSchema)
  .output(badgesMarkSeenOutputSchema);

export const badgesPinContract = oc
  .route({ method: 'PUT', path: '/badges/pin' })
  .input(badgesPinInputSchema)
  .output(badgesPinOutputSchema);

export const badgesPersonalBestContract = oc
  .route({ method: 'GET', path: '/badges/personal-best' })
  .input(badgesPersonalBestInputSchema)
  .output(badgesPersonalBestOutputSchema);

export const badgesContract = {
  book: badgesBookContract,
  detail: badgesDetailContract,
  pending: badgesPendingContract,
  markSeen: badgesMarkSeenContract,
  pin: badgesPinContract,
  personalBest: badgesPersonalBestContract,
};

export type BadgeRarityBand = z.infer<typeof badgeRarityBandSchema>;
export type BadgeRarity = z.infer<typeof badgeRaritySchema>;
export type BadgeProgress = z.infer<typeof badgeProgressSchema>;
export type BadgeBookHiddenSlot = z.infer<typeof badgeBookHiddenSlotSchema>;
export type BadgeBookEntry = z.infer<typeof badgeBookEntrySchema>;
export type BadgeBookSlot = z.infer<typeof badgeBookSlotSchema>;
export type BadgesBookOutput = z.infer<typeof badgesBookOutputSchema>;
export type BadgesDetailInput = z.infer<typeof badgesDetailInputSchema>;
export type BadgesDetailOutput = z.infer<typeof badgesDetailOutputSchema>;
export type BadgeAwardSourceKind = z.infer<typeof badgeAwardSourceKindSchema>;
export type BadgePendingEvent = z.infer<typeof badgePendingEventSchema>;
export type BadgesPendingOutput = z.infer<typeof badgesPendingOutputSchema>;
export type BadgesMarkSeenInput = z.infer<typeof badgesMarkSeenInputSchema>;
export type BadgesMarkSeenOutput = z.infer<typeof badgesMarkSeenOutputSchema>;
export type BadgesPinInput = z.infer<typeof badgesPinInputSchema>;
export type BadgesPinOutput = z.infer<typeof badgesPinOutputSchema>;
export type BadgesPersonalBestInput = z.infer<typeof badgesPersonalBestInputSchema>;
export type BadgesPersonalBestOutput = z.infer<typeof badgesPersonalBestOutputSchema>;
