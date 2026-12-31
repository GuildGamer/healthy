import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load before importing the client — static imports are hoisted, so use dynamic import.
config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env'),
});

const { getPrisma } = await import('../src/index.js');
const prisma = getPrisma();

type ChallengeSeed = {
  slug: string;
  title: string;
  description: string;
  category: 'hypertension' | 'diabetes' | 'asthma' | 'general';
  rewardPoints: number;
  defaultFrequency: 'daily' | 'weekly' | 'monthly';
  /** Enrolled automatically when a user picks this category (keep lean). */
  isDefault: boolean;
  /** Opt-in / higher-friction catalog needs membership. */
  requiresMembership?: boolean;
  /** Lower values surface first in catalog and challenge lists. */
  sortOrder?: number;
  completionKind?:
    'check_in' | 'vitals_bp' | 'evidence_photo' | 'glucose' | 'peak_flow' | 'water' | 'carbs';
  /** Material Community Icons glyph name. */
  icon: string;
  instruction?: string;
  surpriseEvidenceChancePercent?: number;
  surpriseEvidenceWindowSeconds?: number;
  surpriseEvidencePenaltyPoints?: number;
  captureKind?: 'self_report' | 'structured_log' | 'photo' | 'device_sample' | 'device_session';
  deviceMetric?:
    | 'walk'
    | 'run'
    | 'cycle'
    | 'steps'
    | 'sleep'
    | 'weight'
    | 'heart_rate'
    | 'pushups'
    | 'squats'
    | 'plank'
    | 'jumping_jacks'
    | 'burpees'
    | 'sit_ups'
    | 'mountain_climbers'
    | 'lunges';
  targetDurationMinutes?: number;
  targetDistanceMeters?: number;
  targetCount?: number;
};

/**
 * Stands in for an admin-managed catalog. Keep `isDefault` lean (~3–5 opens
 * after condition + general): core daily habits only. Weekly/monthly and
 * higher-friction items stay opt-in via Manage.
 */
const challengeSeeds: ChallengeSeed[] = [
  {
    slug: 'check-blood-pressure',
    title: 'Check your blood pressure',
    description: 'Measure and log your blood pressure reading.',
    category: 'hypertension',
    rewardPoints: 200,
    defaultFrequency: 'daily',
    isDefault: true,
    completionKind: 'vitals_bp',
    icon: 'heart-pulse',
    instruction:
      'Sit still for a minute, then measure and log your systolic and diastolic reading.',
    surpriseEvidenceChancePercent: 50,
    surpriseEvidenceWindowSeconds: 60,
    surpriseEvidencePenaltyPoints: 25,
  },
  {
    slug: 'take-morning-medication',
    title: 'Take morning medication',
    description: 'Take your prescribed medication for the day.',
    category: 'hypertension',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: true,
    icon: 'pill',
    surpriseEvidenceChancePercent: 25,
    surpriseEvidencePenaltyPoints: 25,
  },
  {
    slug: 'low-sodium-meal',
    title: 'Eat a low-sodium meal',
    description: 'Choose one meal today with little or no added salt.',
    category: 'hypertension',
    rewardPoints: 120,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'food-apple',
  },
  {
    slug: 'blood-pressure-week-review',
    title: 'Review your week of readings',
    description: 'Look back at this week’s readings and note any pattern.',
    category: 'hypertension',
    rewardPoints: 350,
    defaultFrequency: 'weekly',
    isDefault: false,
    icon: 'chart-line',
  },
  {
    slug: 'blood-pressure-clinic-check',
    title: 'Have a clinic blood pressure check',
    description: 'Have your blood pressure measured by a professional.',
    category: 'hypertension',
    rewardPoints: 500,
    defaultFrequency: 'monthly',
    isDefault: false,
    icon: 'hospital-building',
  },
  {
    slug: 'glucose-check',
    title: 'Check your blood glucose',
    description: 'Record a fasting or mealtime glucose reading.',
    category: 'diabetes',
    rewardPoints: 200,
    defaultFrequency: 'daily',
    isDefault: true,
    completionKind: 'glucose',
    icon: 'water-check',
    instruction: 'Record a fasting or mealtime glucose reading in mmol/L.',
  },
  {
    slug: 'log-carbohydrates',
    title: 'Log your carbohydrates',
    description: 'Note the carbohydrates in your main meals today.',
    category: 'diabetes',
    rewardPoints: 120,
    defaultFrequency: 'daily',
    isDefault: false,
    completionKind: 'carbs',
    icon: 'food',
    instruction: 'Note the carbohydrates in your main meals, as grams or a short description.',
  },
  {
    slug: 'diabetic-foot-check',
    title: 'Check your feet',
    description: 'Inspect both feet for cuts, blisters or numbness.',
    category: 'diabetes',
    rewardPoints: 350,
    defaultFrequency: 'weekly',
    isDefault: false,
    icon: 'shoe-sneaker',
  },
  {
    slug: 'hba1c-review',
    title: 'Review your HbA1c',
    description: 'Check your latest long-term glucose result with your clinic.',
    category: 'diabetes',
    rewardPoints: 500,
    defaultFrequency: 'monthly',
    isDefault: false,
    icon: 'flask',
  },
  {
    slug: 'asthma-inhaler-check',
    title: 'Take your preventer inhaler',
    description: 'Confirm you used your preventer inhaler as prescribed.',
    category: 'asthma',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: true,
    icon: 'lungs',
  },
  {
    slug: 'peak-flow-reading',
    title: 'Take a peak flow reading',
    description: 'Blow into your peak flow meter and record the best of three.',
    category: 'asthma',
    rewardPoints: 180,
    defaultFrequency: 'daily',
    isDefault: false,
    completionKind: 'peak_flow',
    icon: 'weather-windy',
    instruction: 'Blow into your peak flow meter three times and log the best reading.',
  },
  {
    slug: 'asthma-trigger-review',
    title: 'Review your triggers',
    description: 'Note anything that set off symptoms this week.',
    category: 'asthma',
    rewardPoints: 300,
    defaultFrequency: 'weekly',
    isDefault: false,
    icon: 'alert-circle-outline',
  },
  {
    slug: 'asthma-action-plan-review',
    title: 'Review your action plan',
    description: 'Re-read your written asthma plan and check it is current.',
    category: 'asthma',
    rewardPoints: 500,
    defaultFrequency: 'monthly',
    isDefault: false,
    icon: 'clipboard-text-outline',
  },
  {
    slug: 'log-water-intake',
    title: 'Log your water intake',
    description: 'Track how much water you drank today.',
    category: 'general',
    rewardPoints: 100,
    defaultFrequency: 'daily',
    isDefault: false,
    completionKind: 'water',
    /** Glasses a day; admins can change it in the catalog. */
    targetCount: 8,
    surpriseEvidenceChancePercent: 20,
    surpriseEvidencePenaltyPoints: 10,
    icon: 'cup-water',
    instruction: 'Log how much water you drank today, in glasses or millilitres.',
  },
  {
    slug: 'ten-minute-walk',
    title: 'Take a ten-minute walk',
    description: 'Get outside and move for at least ten minutes.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'walk',
    sortOrder: 5,
    captureKind: 'device_session',
    deviceMetric: 'walk',
    targetDurationMinutes: 10,
    instruction:
      'Walk for at least ten minutes. Start a route on your phone, use a matching workout from your watch, or confirm if you already did.',
  },
  {
    slug: 'five-thousand-steps',
    title: 'Walk 5,000 steps',
    description: 'Reach five thousand steps today, from your phone or watch.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'shoe-print',
    sortOrder: 3,
    captureKind: 'device_sample',
    deviceMetric: 'steps',
    targetCount: 5_000,
    instruction:
      'Reach 5,000 steps. We can read today’s count from this phone or a connected watch.',
  },
  {
    slug: 'twenty-push-ups',
    title: 'Do 5 push-ups',
    description:
      'Prop your phone, get your whole body in frame, and complete your set of push-ups counted on-device.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    requiresMembership: false,
    icon: 'arm-flex',
    sortOrder: 0,
    captureKind: 'device_session',
    deviceMetric: 'pushups',
    targetCount: 5,
    instruction:
      'Prop your phone facing you so your whole body is in the frame: head to feet, both arms visible. Start your first push-up. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'twenty-squats',
    title: 'Do 20 squats',
    description:
      'Prop your phone, face the camera, and complete your set of squats counted on-device.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    requiresMembership: false,
    icon: 'arm-flex',
    sortOrder: 1,
    captureKind: 'device_session',
    deviceMetric: 'squats',
    targetCount: 20,
    instruction:
      'Prop your phone facing you so your whole body is in the frame. Start your first squat. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'sixty-second-plank',
    title: 'Hold a 60-second plank',
    description:
      'Prop your phone facing you and hold a plank while the camera times it.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    requiresMembership: false,
    icon: 'arm-flex',
    sortOrder: 2,
    captureKind: 'device_session',
    deviceMetric: 'plank',
    targetCount: 60,
    instruction:
      'Prop your phone facing you so your face, shoulders, and arms are in the frame. Get into a plank; the timer runs while you hold it. Video stays on this device.',
  },
  {
    slug: 'thirty-jumping-jacks',
    title: 'Do 30 jumping jacks',
    description: 'Face the camera and complete jumping jacks counted on-device.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'arm-flex',
    sortOrder: 3,
    captureKind: 'device_session',
    deviceMetric: 'jumping_jacks',
    targetCount: 30,
    instruction:
      'Prop your phone facing you so your whole body is in the frame. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'ten-burpees',
    title: 'Do 10 burpees',
    description: 'Face the camera and complete burpees counted on-device.',
    category: 'general',
    rewardPoints: 200,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'arm-flex',
    sortOrder: 4,
    captureKind: 'device_session',
    deviceMetric: 'burpees',
    targetCount: 10,
    instruction:
      'Prop your phone facing you so your whole body is in the frame. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'twenty-sit-ups',
    title: 'Do 20 sit-ups',
    description: 'Prop your phone facing you and complete sit-ups counted on-device.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'arm-flex',
    sortOrder: 6,
    captureKind: 'device_session',
    deviceMetric: 'sit_ups',
    targetCount: 20,
    instruction:
      'Prop your phone facing you so your face, shoulders, and torso are in the frame. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'forty-mountain-climbers',
    title: 'Do 40 mountain climbers',
    description: 'Face the camera and complete mountain climbers counted on-device.',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'arm-flex',
    sortOrder: 7,
    captureKind: 'device_session',
    deviceMetric: 'mountain_climbers',
    targetCount: 40,
    instruction:
      'Prop your phone facing you so your whole body is in the frame. Counting begins automatically. Video stays on this device.',
  },
  {
    slug: 'twenty-lunges',
    title: 'Do 20 lunges',
    description: 'Face the camera and complete lunges counted on-device (left plus right).',
    category: 'general',
    rewardPoints: 150,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'arm-flex',
    sortOrder: 8,
    captureKind: 'device_session',
    deviceMetric: 'lunges',
    targetCount: 20,
    instruction:
      'Prop your phone facing you so your whole body is in the frame. Left and right lunges count together. Video stays on this device.',
  },
  {
    slug: 'gym-session',
    title: 'Complete a gym session',
    description: 'Train at the gym and prove it with a photo.',
    category: 'general',
    rewardPoints: 200,
    defaultFrequency: 'daily',
    isDefault: false,
    sortOrder: 1,
    completionKind: 'evidence_photo',
    instruction:
      'Take a selfie at the gym. Your face and the gym (machines, racks, or the gym floor) must be visible. Photos from home will not count.',
    icon: 'dumbbell',
  },
  {
    slug: 'sleep-log',
    title: 'Log last night’s sleep',
    description: 'Record roughly how long you slept and how rested you feel.',
    category: 'general',
    rewardPoints: 100,
    defaultFrequency: 'daily',
    isDefault: false,
    icon: 'sleep',
    captureKind: 'structured_log',
    deviceMetric: 'sleep',
    instruction: 'Enter the time you went to bed and when you woke up. You can also say how rested you feel.',
  },
  {
    slug: 'weekly-weigh-in',
    title: 'Weigh yourself',
    description: 'Step on the scale at the same time of day each week.',
    category: 'general',
    rewardPoints: 300,
    defaultFrequency: 'weekly',
    isDefault: false,
    icon: 'scale-bathroom',
  },
  {
    slug: 'medication-refill',
    title: 'Check your medication supply',
    description: 'Make sure you have enough medication for the coming month.',
    category: 'general',
    rewardPoints: 400,
    defaultFrequency: 'monthly',
    isDefault: false,
    icon: 'medical-bag',
  },
];

/** Day-one opens ≈ general defaults + one condition’s defaults (target ~3–5). */
function assertLeanStarterDefaults(seeds: readonly ChallengeSeed[]): void {
  const defaultsByCategory = new Map<ChallengeSeed['category'], string[]>();

  for (const challenge of seeds) {
    if (!challenge.isDefault) {
      continue;
    }

    const list = defaultsByCategory.get(challenge.category) ?? [];
    list.push(challenge.slug);
    defaultsByCategory.set(challenge.category, list);
  }

  const general = defaultsByCategory.get('general') ?? [];
  if (general.length > 3) {
    throw new Error(`General defaults must stay ≤3 (got ${general.length}: ${general.join(', ')})`);
  }

  for (const category of ['hypertension', 'diabetes', 'asthma'] as const) {
    const list = defaultsByCategory.get(category) ?? [];
    if (list.length > 2) {
      throw new Error(`${category} defaults must stay ≤2 (got ${list.length}: ${list.join(', ')})`);
    }
  }
}

const WHO_PHYSICAL_ACTIVITY_SOURCE = 'WHO physical activity';
const WHO_PHYSICAL_ACTIVITY_URL =
  'https://www.who.int/news-room/fact-sheets/detail/physical-activity';
const WHO_SLEEP_SOURCE = 'WHO sleep recommendations';
const WHO_SLEEP_URL =
  'https://www.who.int/tools/your-life-your-health/life-phases/adulthood-ages-18-65-/move-for-health';

type TipSeed = {
  slug: string;
  category: ChallengeSeed['category'];
  title: string;
  body: string;
  sortOrder: number;
  challengeSlug?: string | null;
  activityKey?: string | null;
  source?: string | null;
  sourceUrl?: string | null;
};

/** Non-fitness general slugs hidden by the competitive fitness pivot. */
const HIDDEN_GENERAL_SLUGS = new Set([
  'log-water-intake',
  'sleep-log',
  'weekly-weigh-in',
  'medication-refill',
]);

function challengeIsActive(challenge: {
  category: ChallengeSeed['category'];
  slug: string;
}): boolean {
  if (challenge.category !== 'general') {
    return false;
  }

  return !HIDDEN_GENERAL_SLUGS.has(challenge.slug);
}

function tipIsActive(tip: { category: TipSeed['category'] }): boolean {
  return tip.category === 'general';
}

const tipSeeds: TipSeed[] = [
  {
    slug: 'salt',
    category: 'hypertension',
    title: 'Reduce salt today for better blood pressure',
    body: 'Most sodium comes from packaged food rather than the salt shaker. Check the labels on bread, sauces and cured meats before you reach for seasoning.',
    sortOrder: 0,
  },
  {
    slug: 'same-time-reading',
    category: 'hypertension',
    title: 'Take your reading at the same time each day',
    body: 'Blood pressure drifts through the day. Measuring at a consistent time, seated and rested for five minutes, makes the trend much easier to read.',
    sortOrder: 1,
  },
  {
    slug: 'post-meal-walk',
    category: 'hypertension',
    title: 'Walk for twenty minutes after your largest meal',
    body: 'A gentle walk after eating softens the post-meal rise in blood pressure, and attaching it to a meal you already eat makes the habit stick.',
    sortOrder: 2,
  },
  {
    slug: 'meal-order',
    category: 'diabetes',
    title: 'Eat protein or fibre before the carbohydrate',
    body: 'Order matters. Starting a meal with vegetables or protein slows how quickly glucose arrives in your bloodstream.',
    sortOrder: 0,
  },
  {
    slug: 'foot-check',
    category: 'diabetes',
    title: 'Check your feet when you take your socks off',
    body: 'Attaching the check to something you already do every day makes it stick. Look for cuts, blisters and changes in colour.',
    sortOrder: 1,
  },
  {
    slug: 'fast-carb',
    category: 'diabetes',
    title: 'Keep a fast-acting carbohydrate within reach',
    body: 'Glucose tablets or a small juice in your bag turns a low into a minor interruption rather than an emergency.',
    sortOrder: 2,
  },
  {
    slug: 'rinse-inhaler',
    category: 'asthma',
    title: 'Rinse your mouth after your preventer inhaler',
    body: 'A quick rinse and spit reduces irritation and the risk of thrush from inhaled steroids.',
    sortOrder: 0,
  },
  {
    slug: 'inhaler-technique',
    category: 'asthma',
    title: 'Check your inhaler technique once a month',
    body: 'Technique slips quietly over time. A slow, deep breath held for ten seconds delivers far more of the dose than a fast one.',
    sortOrder: 1,
  },
  {
    slug: 'trigger-notes',
    category: 'asthma',
    title: 'Note what you were doing when symptoms start',
    body: 'Patterns show up quickly once written down, whether that is cold air, dust, exercise or one particular room.',
    sortOrder: 2,
  },
  {
    slug: 'water-before-meals',
    category: 'general',
    title: 'Drink a glass of water before each meal',
    body: 'It is the easiest hydration habit to remember, because the reminder is already built into your day.',
    sortOrder: 0,
    activityKey: 'water',
  },
  {
    slug: 'hourly-movement',
    category: 'general',
    title: 'Stand up and move for two minutes every hour',
    body: 'Breaking up long stretches of sitting does more for circulation and stiffness than any single workout.',
    sortOrder: 1,
    activityKey: 'hourly-move',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'sleep-schedule',
    category: 'general',
    title: 'Keep your sleep and wake times consistent',
    body: 'A steady schedule does more for how rested you feel than the total number of hours you spend in bed.',
    sortOrder: 2,
  },
  {
    slug: 'benefit-pushups',
    category: 'general',
    title: 'A short set still counts',
    body: 'Muscle-strengthening on two or more days a week keeps you in the fight. A short set today counts toward that.',
    sortOrder: 10,
    challengeSlug: 'twenty-push-ups',
    activityKey: 'pushups',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'benefit-squats',
    category: 'general',
    title: 'Legs win contests too',
    body: 'Squats build the strength you use every day, and they are an easy contest to settle with friends.',
    sortOrder: 10,
    challengeSlug: 'twenty-squats',
    activityKey: 'squats',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'benefit-plank',
    category: 'general',
    title: 'Hold longer, climb the board',
    body: 'Core endurance is a fair contest: longest hold wins, timed by your camera.',
    sortOrder: 10,
    challengeSlug: 'sixty-second-plank',
    activityKey: 'plank',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'benefit-walk',
    category: 'general',
    title: 'Why a ten-minute walk matters',
    body: 'Adults need regular aerobic activity. Even a short brisk walk adds minutes toward the weekly goal.',
    sortOrder: 11,
    challengeSlug: 'ten-minute-walk',
    activityKey: 'walk',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'benefit-steps',
    category: 'general',
    title: 'Why daily steps matter',
    body: 'Accumulating movement through the day helps meet recommended activity levels. Steps are a simple way to track that.',
    sortOrder: 12,
    challengeSlug: 'five-thousand-steps',
    activityKey: 'steps',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
  {
    slug: 'benefit-sleep',
    category: 'general',
    title: 'Why logging sleep matters',
    body: 'Noticing how long you slept and how rested you feel makes patterns visible, and good sleep supports everyday health.',
    sortOrder: 13,
    challengeSlug: 'sleep-log',
    activityKey: 'sleep',
    source: WHO_SLEEP_SOURCE,
    sourceUrl: WHO_SLEEP_URL,
  },
  {
    slug: 'benefit-asthma-activity',
    category: 'asthma',
    title: 'Why gentle activity still matters',
    body: 'Staying active, at a pace that feels safe for you, supports lung health and everyday fitness. Warm up and follow your care plan.',
    sortOrder: 10,
    activityKey: 'asthma-activity',
    source: WHO_PHYSICAL_ACTIVITY_SOURCE,
    sourceUrl: WHO_PHYSICAL_ACTIVITY_URL,
  },
];

const DEFAULT_APPLE_BUNDLE_ID = 'com.healthyapp.app';

/** Explicit `true`/`false`; unset falls back to `defaultWhenUnset`. */
function envFlag(name: string, defaultWhenUnset: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (raw === undefined || raw === '') {
    return defaultWhenUnset;
  }
  return raw === 'true' || raw === '1' || raw === 'yes';
}

/**
 * Monthly Apple IAP SKU for the starter plan.
 * Prefer `APPLE_IAP_MONTHLY_PRODUCT_ID`, else `${APPLE_BUNDLE_ID}.premium.month`.
 */
function resolveAppleMonthlyProductId(): string {
  const explicit = process.env.APPLE_IAP_MONTHLY_PRODUCT_ID?.trim();
  if (explicit) {
    return explicit;
  }

  const bundleId = process.env.APPLE_BUNDLE_ID?.trim() || DEFAULT_APPLE_BUNDLE_ID;
  return `${bundleId}.premium.month`;
}

const DEFAULT_GOOGLE_MONTHLY_PRODUCT_ID = 'com.beatset.app.premium.month';

/**
 * Monthly Google Play SKU for the starter plan.
 * Prefer `GOOGLE_IAP_MONTHLY_PRODUCT_ID`, else `com.beatset.app.premium.month`.
 */
function resolveGoogleMonthlyProductId(): string {
  const explicit = process.env.GOOGLE_IAP_MONTHLY_PRODUCT_ID?.trim();
  if (explicit) {
    return explicit;
  }

  return DEFAULT_GOOGLE_MONTHLY_PRODUCT_ID;
}

/**
 * Catalog + optional local fixtures.
 * Safe to re-run: challenge/tip/membership/experiment rows are upserted.
 * Set `SEED_DEV_FIXTURES=false` on prod/staging to skip disposable waitlist rows.
 */
async function main(): Promise<void> {
  assertLeanStarterDefaults(challengeSeeds);

  const seedDevFixtures = envFlag('SEED_DEV_FIXTURES', true);
  const appleMonthlyProductId = resolveAppleMonthlyProductId();
  const appleProductLive = envFlag('SEED_APPLE_PRODUCT_LIVE', false);
  const googleMonthlyProductId = resolveGoogleMonthlyProductId();
  const googleProductLive = envFlag('SEED_GOOGLE_PRODUCT_LIVE', false);

  if (seedDevFixtures) {
    await prisma.waitlistEntry.upsert({
      where: { email: 'seed@example.com' },
      create: {
        email: 'seed@example.com',
        source: 'seed',
      },
      update: {
        source: 'seed',
      },
    });
  }

  for (const challenge of challengeSeeds) {
    const completionKind = challenge.completionKind ?? 'check_in';
    const instruction = challenge.instruction ?? challenge.description;
    const captureKind =
      challenge.captureKind ??
      (completionKind === 'evidence_photo'
        ? 'photo'
        : completionKind === 'check_in'
          ? 'self_report'
          : 'structured_log');

    const isActive = challengeIsActive(challenge);

    await prisma.challenge.upsert({
      where: { slug: challenge.slug },
      create: {
        ...challenge,
        requiresMembership: challenge.requiresMembership ?? !challenge.isDefault,
        completionKind,
        captureKind,
        instruction,
        isActive,
        surpriseEvidenceChancePercent: challenge.surpriseEvidenceChancePercent ?? 0,
        surpriseEvidenceWindowSeconds: challenge.surpriseEvidenceWindowSeconds ?? 60,
        surpriseEvidencePenaltyPoints: challenge.surpriseEvidencePenaltyPoints ?? 25,
        sortOrder: challenge.sortOrder ?? 100,
      },
      update: {
        title: challenge.title,
        description: challenge.description,
        category: challenge.category,
        rewardPoints: challenge.rewardPoints,
        defaultFrequency: challenge.defaultFrequency,
        isDefault: challenge.isDefault,
        requiresMembership: challenge.requiresMembership ?? !challenge.isDefault,
        isActive,
        sortOrder: challenge.sortOrder ?? 100,
        completionKind,
        captureKind,
        deviceMetric: challenge.deviceMetric ?? null,
        targetDurationMinutes: challenge.targetDurationMinutes ?? null,
        targetDistanceMeters: challenge.targetDistanceMeters ?? null,
        targetCount: challenge.targetCount ?? null,
        instruction,
        icon: challenge.icon,
        surpriseEvidenceChancePercent: challenge.surpriseEvidenceChancePercent ?? 0,
        surpriseEvidenceWindowSeconds: challenge.surpriseEvidenceWindowSeconds ?? 60,
        surpriseEvidencePenaltyPoints: challenge.surpriseEvidencePenaltyPoints ?? 25,
      },
    });
  }

  await prisma.poseGateSetting.upsert({
    where: { metric: 'pushups' },
    create: {
      id: 'pose_gate_pushups_default',
      metric: 'pushups',
      returnFraction: 0.8,
      returnConfirmFrames: 2,
      minRepIntervalMs: 240,
      enterThreshold: 0.7,
      exitThreshold: 0.3,
    },
    // Do not overwrite admin-tuned dials on re-seed.
    update: {},
  });

  for (const tip of tipSeeds) {
    const challengeSlug = tip.challengeSlug ?? null;
    const activityKey = tip.activityKey ?? null;
    const source = tip.source ?? null;
    const sourceUrl = tip.sourceUrl ?? null;
    const isActive = tipIsActive(tip);

    await prisma.tip.upsert({
      where: { slug: tip.slug },
      create: {
        slug: tip.slug,
        category: tip.category,
        title: tip.title,
        body: tip.body,
        sortOrder: tip.sortOrder,
        isActive,
        challengeSlug,
        activityKey,
        source,
        sourceUrl,
      },
      update: {
        category: tip.category,
        title: tip.title,
        body: tip.body,
        sortOrder: tip.sortOrder,
        isActive,
        challengeSlug,
        activityKey,
        source,
        sourceUrl,
      },
    });
  }

  await prisma.membershipPlan.upsert({
    where: { slug: 'healthy-starter' },
    create: {
      slug: 'healthy-starter',
      name: 'Beatset',
      tagline: 'Keep the streak honest. One clear membership.',
      features: [
        'Unlimited camera-counted sets after two free starts',
        'Walks stay free for everyone',
        'Full fitness challenge catalog',
        'Up to five reminders per challenge',
        'Finish-what-you-started nudges',
      ],
      interval: 'month',
      isActive: true,
      sortOrder: 0,
      headline: 'Stay a step ahead',
      ctaLabel: null,
      paymentMethodIds: [],
      prices: {
        create: [
          { marketKey: 'NG', currency: 'NGN', amountMinor: 120_000 },
          { marketKey: '*', currency: 'USD', amountMinor: 399 },
        ],
      },
    },
    update: {
      name: 'Beatset',
      tagline: 'Keep the streak honest. One clear membership.',
      features: [
        'Unlimited camera-counted sets after two free starts',
        'Walks stay free for everyone',
        'Full fitness challenge catalog',
        'Up to five reminders per challenge',
        'Finish-what-you-started nudges',
      ],
      isActive: true,
      headline: 'Stay a step ahead',
    },
  });

  const starter = await prisma.membershipPlan.findUnique({
    where: { slug: 'healthy-starter' },
    select: { id: true },
  });

  if (starter) {
    await prisma.membershipPlanPrice.upsert({
      where: {
        planId_marketKey: { planId: starter.id, marketKey: 'NG' },
      },
      create: {
        planId: starter.id,
        marketKey: 'NG',
        currency: 'NGN',
        amountMinor: 120_000,
      },
      update: { currency: 'NGN', amountMinor: 120_000 },
    });
    await prisma.membershipPlanPrice.upsert({
      where: {
        planId_marketKey: { planId: starter.id, marketKey: '*' },
      },
      create: {
        planId: starter.id,
        marketKey: '*',
        currency: 'USD',
        amountMinor: 399,
      },
      update: { currency: 'USD', amountMinor: 399 },
    });
    const existingAppleProduct = await prisma.membershipProduct.findFirst({
      where: {
        planId: starter.id,
        provider: 'apple',
        marketKey: '*',
      },
      select: { id: true },
    });

    if (existingAppleProduct) {
      await prisma.membershipProduct.update({
        where: { id: existingAppleProduct.id },
        data: {
          providerProductId: appleMonthlyProductId,
          isLive: appleProductLive,
        },
      });
    } else {
      await prisma.membershipProduct.create({
        data: {
          planId: starter.id,
          provider: 'apple',
          providerProductId: appleMonthlyProductId,
          marketKey: '*',
          isLive: appleProductLive,
        },
      });
    }

    const existingGoogleProduct = await prisma.membershipProduct.findFirst({
      where: {
        planId: starter.id,
        provider: 'google',
        marketKey: '*',
      },
      select: { id: true },
    });

    if (existingGoogleProduct) {
      await prisma.membershipProduct.update({
        where: { id: existingGoogleProduct.id },
        data: {
          providerProductId: googleMonthlyProductId,
          isLive: googleProductLive,
        },
      });
    } else {
      await prisma.membershipProduct.create({
        data: {
          planId: starter.id,
          provider: 'google',
          providerProductId: googleMonthlyProductId,
          marketKey: '*',
          isLive: googleProductLive,
        },
      });
    }
  }

  await prisma.experiment.upsert({
    where: { key: 'engagement_holdout_v1' },
    create: {
      id: 'exp_engagement_holdout_v1',
      key: 'engagement_holdout_v1',
      name: 'Engagement holdout',
      description:
        'Ended: cadence treatment caps retired; all members keep original six-slot schedule. Group board_move burst policy is unchanged.',
      status: 'ended',
      primaryMetric: 'completion_rate',
      startAt: new Date(),
      endAt: new Date(),
      variants: {
        create: [
          {
            id: 'var_engagement_holdout_v1_holdout',
            key: 'holdout',
            name: 'Holdout',
            weight: 1,
          },
          {
            id: 'var_engagement_holdout_v1_treatment',
            key: 'treatment',
            name: 'Treatment',
            weight: 9,
          },
        ],
      },
    },
    update: {
      name: 'Engagement holdout',
      description:
        'Ended: cadence treatment caps retired; all members keep original six-slot schedule. Group board_move burst policy is unchanged.',
      status: 'ended',
      primaryMetric: 'completion_rate',
      endAt: new Date(),
    },
  });

  const holdoutExperiment = await prisma.experiment.findUnique({
    where: { key: 'engagement_holdout_v1' },
    select: { id: true },
  });

  if (holdoutExperiment) {
    await prisma.experimentVariant.upsert({
      where: {
        experimentId_key: {
          experimentId: holdoutExperiment.id,
          key: 'holdout',
        },
      },
      create: {
        id: 'var_engagement_holdout_v1_holdout',
        experimentId: holdoutExperiment.id,
        key: 'holdout',
        name: 'Holdout',
        weight: 1,
      },
      update: { name: 'Holdout', weight: 1 },
    });
    await prisma.experimentVariant.upsert({
      where: {
        experimentId_key: {
          experimentId: holdoutExperiment.id,
          key: 'treatment',
        },
      },
      create: {
        id: 'var_engagement_holdout_v1_treatment',
        experimentId: holdoutExperiment.id,
        key: 'treatment',
        name: 'Treatment',
        weight: 9,
      },
      update: { name: 'Treatment', weight: 9 },
    });
  }

  // eslint-disable-next-line no-console
  console.log(
    `Seed complete: ${seedDevFixtures ? 'dev fixtures, ' : ''}${challengeSeeds.length} challenges, ${tipSeeds.length} tips, membership starter (apple=${appleMonthlyProductId}, isLive=${appleProductLive}; google=${googleMonthlyProductId}, isLive=${googleProductLive}), engagement holdout`,
  );
}

try {
  await main();
} catch (error: unknown) {
  console.error(error);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
