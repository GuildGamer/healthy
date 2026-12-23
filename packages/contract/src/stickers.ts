import { oc } from '@orpc/contract';
import { z } from 'zod';
import { deviceMetricSchema } from './challenge-capture.js';
import { matchMetricSchema } from './match-board.js';

/** Launch book size: on-ramp, strength, runs, contests, and hidden. Limited editions sit outside this count. */
export const STICKER_LAUNCH_COUNT = 30;

/** Rarity percentages stay hidden until this many members have played in the last 30 days. */
export const STICKER_RARITY_MIN_ACTIVE_MEMBERS = 1_000;

export const stickerGroupSchema = z.enum([
  'firsts',
  'strength',
  'runs',
  'contests',
  'hidden',
  'limited',
]);

export const stickerKindSchema = z.enum(['once', 'ladder', 'repeatable', 'limited']);

export const stickerShapeSchema = z.enum(['scallop', 'blob', 'shield', 'round']);

/**
 * Fill token for the sticker. Activity stickers use that activity's tone;
 * firsts, runs, hidden and limited use streak amber; contest honors take
 * whichever activity the contest was (`contest`).
 */
export const stickerToneSchema = z.enum(['amber', 'strength', 'walk', 'contest']);

export const stickerArtSchema = z.enum([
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

export const stickerLevelUnitSchema = z.enum(['reps', 'seconds', 'metres', 'days']);

export const stickerMonthSchema = z.string().regex(/^\d{4}-\d{2}$/);

export const stickerIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_]*$/);

export const stickerLevelsSchema = z.object({
  unit: stickerLevelUnitSchema,
  /** Bronze, silver, gold thresholds, in `unit`. */
  thresholds: z.tuple([
    z.number().int().positive(),
    z.number().int().positive(),
    z.number().int().positive(),
  ]),
});

export const stickerDefinitionSchema = z
  .object({
    id: stickerIdSchema,
    name: z.string().min(1),
    story: z.string().min(1),
    /** Exact earn rule, shown on the detail page. */
    howToEarn: z.string().min(1),
    group: stickerGroupSchema,
    kind: stickerKindSchema,
    levels: stickerLevelsSchema.nullable(),
    /** Set when the sticker is about one activity; otherwise null. */
    metric: matchMetricSchema.nullable(),
    shape: stickerShapeSchema,
    tone: stickerToneSchema,
    art: stickerArtSchema,
    hidden: z.boolean(),
    /** Calendar month a limited edition can be earned, `YYYY-MM`. */
    month: stickerMonthSchema.optional(),
  })
  .superRefine((sticker, context) => {
    if (sticker.kind === 'ladder' && sticker.levels === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A ladder sticker needs bronze, silver and gold thresholds',
        path: ['levels'],
      });
    }

    if (sticker.kind !== 'ladder' && sticker.levels !== null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only a ladder sticker carries level thresholds',
        path: ['levels'],
      });
    }

    if (sticker.kind === 'limited' && sticker.month === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A limited sticker needs its month',
        path: ['month'],
      });
    }

    if (sticker.kind !== 'limited' && sticker.month !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only a limited sticker carries a month',
        path: ['month'],
      });
    }

    if (sticker.hidden !== (sticker.group === 'hidden')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Hidden is true only for stickers in the hidden group',
        path: ['hidden'],
      });
    }
  });

export type StickerGroup = z.infer<typeof stickerGroupSchema>;
export type StickerKind = z.infer<typeof stickerKindSchema>;
export type StickerShape = z.infer<typeof stickerShapeSchema>;
export type StickerTone = z.infer<typeof stickerToneSchema>;
export type StickerArt = z.infer<typeof stickerArtSchema>;
export type StickerLevelUnit = z.infer<typeof stickerLevelUnitSchema>;
export type StickerLevels = z.infer<typeof stickerLevelsSchema>;
export type StickerDefinition = z.infer<typeof stickerDefinitionSchema>;
export type StickerId = StickerDefinition['id'];

const launchStickers = [
  {
    id: 'first_rep',
    name: 'First rep',
    story: 'The camera saw it. It counts.',
    howToEarn: 'Finish your first camera-counted set',
    group: 'firsts',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'thumb',
    hidden: false,
  },
  {
    id: 'in_the_game',
    name: 'In the game',
    story: 'You showed up and stayed.',
    howToEarn: 'Finish your first contest (be on the board when it ends)',
    group: 'firsts',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'got_em',
    name: "Got 'em",
    story: 'Somebody just got passed.',
    howToEarn: 'Pass someone on a contest board for the first time',
    group: 'firsts',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'blob',
    tone: 'amber',
    art: 'flex',
    hidden: false,
  },
  {
    id: 'squad_up',
    name: 'Squad up',
    story: 'You brought the group.',
    howToEarn: 'Start a contest that 3 or more people join',
    group: 'firsts',
    kind: 'once',
    levels: null,
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'victory',
    hidden: false,
  },
  {
    id: 'pushup_power',
    name: 'Push-up power',
    story: 'Chest to the floor, every one.',
    howToEarn: '25 / 50 / 100 push-ups, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [25, 50, 100] },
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
    howToEarn: '1 min / 2 min / 5 min plank, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'seconds', thresholds: [60, 120, 300] },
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
    howToEarn: '15 / 30 / 60 burpees, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [15, 30, 60] },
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
    howToEarn: '50 / 100 / 250 jumping jacks, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [50, 100, 250] },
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
    howToEarn: '50 / 100 / 200 mountain climbers, unbroken, in one set',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'reps', thresholds: [50, 100, 200] },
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
    howToEarn: '5 km / 10 km / 21 km in one walk',
    group: 'strength',
    kind: 'ladder',
    levels: { unit: 'metres', thresholds: [5_000, 10_000, 21_000] },
    metric: 'walk',
    shape: 'scallop',
    tone: 'walk',
    art: 'walk',
    hidden: false,
  },
  {
    id: 'on_a_run',
    name: 'On a run',
    story: 'Day after day after day.',
    howToEarn: '7 / 30 / 100 days running',
    group: 'runs',
    kind: 'ladder',
    levels: { unit: 'days', thresholds: [7, 30, 100] },
    metric: null,
    shape: 'round',
    tone: 'amber',
    art: 'victory',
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
    howToEarn: 'Top spot when a contest ends',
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
    howToEarn: 'Most in one day of a contest',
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
    id: 'first_score',
    name: 'First score',
    story: 'First on the board after a contest starts.',
    howToEarn: 'First on the board after a contest starts',
    group: 'contests',
    kind: 'repeatable',
    levels: null,
    metric: null,
    shape: 'round',
    tone: 'contest',
    art: 'thumb',
    hidden: false,
  },
  {
    id: 'iron_week',
    name: 'Iron week',
    story: 'Played every day of a 7-day contest.',
    howToEarn: 'Played every day of a 7-day contest',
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
    id: 'early_bird',
    name: 'Early bird',
    story: 'Before the city woke up.',
    howToEarn: 'A set before 6:00',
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
    story: 'Set off after the streetlights came on.',
    howToEarn: 'A set after 22:00',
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
] as const satisfies readonly StickerDefinition[];

/**
 * First-year limited editions from the design catalogue. October–December 2026
 * cover the months the book preview already shows; January–December 2027 are
 * the named first-year set (`Gone · Jan 2027`).
 */
const limitedStickers = [
  limitedSticker({
    id: 'burpee_october_2026',
    name: 'Burpee October',
    howToEarn: '500 burpees in October',
    month: '2026-10',
    metric: 'burpees',
    art: 'burpee',
  }),
  limitedSticker({
    id: 'no_skip_november_2026',
    name: 'No-skip November',
    howToEarn: 'A set every day of November',
    month: '2026-11',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'december_100_2026',
    name: 'December 100',
    howToEarn: '100 push-ups in one day in December',
    month: '2026-12',
    metric: 'pushups',
    art: 'pushups',
  }),
  limitedSticker({
    id: 'fresh_start_2027',
    name: 'Fresh start',
    howToEarn: '20 sets in January',
    month: '2027-01',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'heart_work_2027',
    name: 'Heart work',
    howToEarn: 'Play 14 days in February',
    month: '2027-02',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'march_on_2027',
    name: 'March on',
    howToEarn: 'Walk 50 km in March',
    month: '2027-03',
    metric: 'walk',
    art: 'walk',
  }),
  limitedSticker({
    id: 'core_april_2027',
    name: 'Core April',
    howToEarn: '1,000 sit-ups in April',
    month: '2027-04',
    metric: 'sit_ups',
    art: 'pushups',
  }),
  limitedSticker({
    id: 'squad_may_2027',
    name: 'Squad May',
    howToEarn: 'Finish 3 contests in May',
    month: '2027-05',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'halfway_2027',
    name: 'Halfway',
    howToEarn: '30-day run ending in June',
    month: '2027-06',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'heat_check_2027',
    name: 'Heat check',
    howToEarn: 'A set every day for 10 days in July',
    month: '2027-07',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'plank_august_2027',
    name: 'Plank August',
    howToEarn: '30 minutes of plank in August',
    month: '2027-08',
    metric: 'plank',
    art: 'plank',
  }),
  limitedSticker({
    id: 'back_at_it_2027',
    name: 'Back at it',
    howToEarn: '25 sets in September',
    month: '2027-09',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'burpee_october_2027',
    name: 'Burpee October',
    howToEarn: '500 burpees in October',
    month: '2027-10',
    metric: 'burpees',
    art: 'burpee',
  }),
  limitedSticker({
    id: 'no_skip_november_2027',
    name: 'No-skip November',
    howToEarn: 'A set every day of November',
    month: '2027-11',
    metric: null,
    art: 'victory',
  }),
  limitedSticker({
    id: 'december_100_2027',
    name: 'December 100',
    howToEarn: '100 push-ups in one day in December',
    month: '2027-12',
    metric: 'pushups',
    art: 'pushups',
  }),
] as const satisfies readonly StickerDefinition[];

function limitedSticker(input: {
  id: string;
  name: string;
  howToEarn: string;
  month: string;
  metric: StickerDefinition['metric'];
  art: StickerArt;
}): StickerDefinition {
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

/** The 30 launch stickers, in book order. */
export const STICKER_LAUNCH_CATALOGUE: readonly StickerDefinition[] = launchStickers;

/** Monthly limited editions currently in the catalogue. */
export const STICKER_LIMITED_CATALOGUE: readonly StickerDefinition[] = limitedStickers;

/** Launch stickers plus limited editions. */
export const STICKER_CATALOGUE: readonly StickerDefinition[] = [
  ...STICKER_LAUNCH_CATALOGUE,
  ...STICKER_LIMITED_CATALOGUE,
];

const stickerById = new Map(STICKER_CATALOGUE.map((sticker) => [sticker.id, sticker]));

export function stickerDefinitionById(id: string): StickerDefinition | undefined {
  return stickerById.get(id);
}

export function isLaunchSticker(sticker: StickerDefinition): boolean {
  return sticker.group !== 'limited';
}

export const stickerRarityBandSchema = z.enum(['common', 'uncommon', 'rare', 'legendary']);

export const stickerRaritySchema = z.object({
  holders: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  /** Share of active members who hold this sticker, 0–1. */
  share: z.number().min(0).max(1),
  band: stickerRarityBandSchema,
});

export const stickerProgressSchema = z.object({
  best: z.number().int().nonnegative(),
  /** Next threshold still open, or null when the sticker (or gold) is held. */
  next: z.number().int().positive().nullable(),
});

export const stickerBookHiddenSlotSchema = z.object({
  hidden: z.literal(true),
  shape: stickerShapeSchema,
});

export const stickerBookEntrySchema = z.object({
  hidden: z.literal(false),
  sticker: stickerDefinitionSchema,
  /** 0 when not a ladder or not yet earned; 1 bronze, 2 silver, 3 gold. */
  level: z.number().int().min(0).max(3),
  count: z.number().int().nonnegative(),
  progress: stickerProgressSchema.nullable(),
  earnedAt: z.string().datetime().nullable(),
});

export const stickerBookSlotSchema = z.discriminatedUnion('hidden', [
  stickerBookHiddenSlotSchema,
  stickerBookEntrySchema,
]);

export const stickerBookRarestSchema = z.object({
  stickerId: stickerIdSchema,
  name: z.string().min(1),
  rarity: stickerRaritySchema.nullable(),
});

export const stickersBookOutputSchema = z.object({
  earnedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().positive(),
  rarestHeld: stickerBookRarestSchema.nullable(),
  slots: z.array(stickerBookSlotSchema),
});

export const stickersDetailInputSchema = z.object({
  id: stickerIdSchema,
});

export const stickerLadderLevelSchema = z.object({
  level: z.number().int().min(1).max(3),
  threshold: z.number().int().positive(),
  earnedAt: z.string().datetime().nullable(),
});

export const stickerProofSchema = z.object({
  summary: z.string().min(1),
  proofClipId: z.string().min(1).nullable(),
});

export const stickersDetailOutputSchema = z.object({
  sticker: stickerDefinitionSchema,
  ladder: z.array(stickerLadderLevelSchema),
  rarity: stickerRaritySchema.nullable(),
  best: z.number().int().nonnegative().nullable(),
  remaining: z.number().int().nonnegative().nullable(),
  proof: stickerProofSchema.nullable(),
  level: z.number().int().min(0).max(3),
  count: z.number().int().nonnegative(),
  earnedAt: z.string().datetime().nullable(),
});

export const stickerAwardSourceKindSchema = z.enum([
  'practice_set',
  'challenge_set',
  'match_attempt',
  'match_settled',
  'streak',
  'deck_day',
]);

export const stickerPendingEventSchema = z.object({
  id: z.string().min(1),
  stickerId: stickerIdSchema,
  sticker: stickerDefinitionSchema,
  level: z.number().int().min(0).max(3),
  sourceKind: stickerAwardSourceKindSchema,
  sourceId: z.string().min(1),
  proofClipId: z.string().min(1).nullable(),
  createdAt: z.string().datetime(),
  rarity: stickerRaritySchema.nullable(),
});

export const stickersPendingOutputSchema = z.object({
  events: z.array(stickerPendingEventSchema),
});

export const stickersMarkSeenInputSchema = z.object({
  eventIds: z.array(z.string().min(1)).min(1).max(50),
});

export const stickersMarkSeenOutputSchema = z.object({
  seenIds: z.array(z.string().min(1)),
});

export const stickersPinInputSchema = z.object({
  stickerId: stickerIdSchema.nullable(),
});

export const stickersPinOutputSchema = z.object({
  pinnedStickerId: stickerIdSchema.nullable(),
});

/** Whether a set just finished is a personal best, for the share card's "New PB" sticker. */
export const stickersPersonalBestInputSchema = z.object({
  metric: deviceMetricSchema,
  /** The set's amount: reps, or seconds for a plank. */
  amount: z.number().int().positive(),
});

export const stickersPersonalBestOutputSchema = z.object({
  /** The best camera-counted set before this one; null when this is the first. */
  previousBest: z.number().int().nonnegative().nullable(),
  /** True when the set beats a previous best. A first-ever set is not a personal best. */
  isPersonalBest: z.boolean(),
});

export const stickersBookContract = oc
  .route({ method: 'GET', path: '/stickers/book' })
  .output(stickersBookOutputSchema);

export const stickersDetailContract = oc
  .route({ method: 'GET', path: '/stickers/detail' })
  .input(stickersDetailInputSchema)
  .output(stickersDetailOutputSchema);

export const stickersPendingContract = oc
  .route({ method: 'GET', path: '/stickers/pending' })
  .output(stickersPendingOutputSchema);

export const stickersMarkSeenContract = oc
  .route({ method: 'POST', path: '/stickers/seen' })
  .input(stickersMarkSeenInputSchema)
  .output(stickersMarkSeenOutputSchema);

export const stickersPinContract = oc
  .route({ method: 'PUT', path: '/stickers/pin' })
  .input(stickersPinInputSchema)
  .output(stickersPinOutputSchema);

export const stickersPersonalBestContract = oc
  .route({ method: 'GET', path: '/stickers/personal-best' })
  .input(stickersPersonalBestInputSchema)
  .output(stickersPersonalBestOutputSchema);

export const stickersContract = {
  book: stickersBookContract,
  detail: stickersDetailContract,
  pending: stickersPendingContract,
  markSeen: stickersMarkSeenContract,
  pin: stickersPinContract,
  personalBest: stickersPersonalBestContract,
};

export type StickerRarityBand = z.infer<typeof stickerRarityBandSchema>;
export type StickerRarity = z.infer<typeof stickerRaritySchema>;
export type StickerProgress = z.infer<typeof stickerProgressSchema>;
export type StickerBookHiddenSlot = z.infer<typeof stickerBookHiddenSlotSchema>;
export type StickerBookEntry = z.infer<typeof stickerBookEntrySchema>;
export type StickerBookSlot = z.infer<typeof stickerBookSlotSchema>;
export type StickersBookOutput = z.infer<typeof stickersBookOutputSchema>;
export type StickersDetailInput = z.infer<typeof stickersDetailInputSchema>;
export type StickersDetailOutput = z.infer<typeof stickersDetailOutputSchema>;
export type StickerAwardSourceKind = z.infer<typeof stickerAwardSourceKindSchema>;
export type StickerPendingEvent = z.infer<typeof stickerPendingEventSchema>;
export type StickersPendingOutput = z.infer<typeof stickersPendingOutputSchema>;
export type StickersMarkSeenInput = z.infer<typeof stickersMarkSeenInputSchema>;
export type StickersMarkSeenOutput = z.infer<typeof stickersMarkSeenOutputSchema>;
export type StickersPinInput = z.infer<typeof stickersPinInputSchema>;
export type StickersPinOutput = z.infer<typeof stickersPinOutputSchema>;
export type StickersPersonalBestInput = z.infer<typeof stickersPersonalBestInputSchema>;
export type StickersPersonalBestOutput = z.infer<typeof stickersPersonalBestOutputSchema>;
