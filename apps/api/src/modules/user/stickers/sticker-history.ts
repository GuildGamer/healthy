import type { DeviceMetric, PrismaClient } from '@product/db';
import { DEFAULT_TIME_ZONE, dayKeyFor, shiftDayKey } from '../../../shared/utils/day-key.js';
import { computeMatchHonors } from '../matches/match-honors.js';
import {
  computeStandings,
  type MatchScoringRules,
  type StandingEvent,
  type StandingParticipant,
} from '../matches/match-standings.js';
import {
  GIANT_SLAYER_BEST_MULTIPLIER,
  LAST_MINUTE_WINDOW_MS,
} from './constants/stickers.js';
import { isCountedSet, strengthAmount } from './rules/amount.js';
import type {
  CameraSetFact,
  CameraSetHistory,
  DeckDayFact,
  DeckDayHistory,
  HeldById,
  HeldSticker,
  LimitedMonthTally,
  MatchAttemptFact,
  MatchAttemptHistory,
  MatchSettledFact,
  MatchSettledHistory,
  StreakFact,
  StreakHistory,
} from './types/sticker-award.js';

export type ActivityRow = {
  id: string;
  metric: string;
  source: string;
  count: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  endedAt: Date | null;
  createdAt: Date;
};

export async function loadHeld(prisma: PrismaClient, userId: string): Promise<HeldById> {
  const rows = await prisma.stickerAward.findMany({
    where: { userId },
    select: { stickerId: true, level: true, count: true },
  });

  return new Map(rows.map((row) => [row.stickerId, row]));
}

export async function loadTimeZone(prisma: PrismaClient, userId: string): Promise<string> {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { timeZone: true },
  });

  return profile?.timeZone ?? DEFAULT_TIME_ZONE;
}

export async function loadCameraSetHistory(
  prisma: PrismaClient,
  userId: string,
  fact: CameraSetFact,
): Promise<CameraSetHistory> {
  const [held, timeZone, logs] = await Promise.all([
    loadHeld(prisma, userId),
    loadTimeZone(prisma, userId),
    loadActivityRows(prisma, userId),
  ]);

  const dayKey = dayKeyFor(timeZone, fact.occurredAt);
  const month = dayKey.slice(0, 7);
  const earlierPoseSets = logs.filter(
    (row) =>
      row.source === 'in_app_pose' &&
      row.metric !== 'walk' &&
      occurredAt(row).getTime() < fact.occurredAt.getTime(),
  );

  return {
    held,
    timeZone,
    isFirstCameraSet:
      fact.source === 'in_app_pose' && fact.metric !== 'walk' && earlierPoseSets.length === 0,
    previousBestByMetric: previousBests(logs, fact),
    personalBestMetricsToday: personalBestMetricsToday(logs, timeZone, dayKey),
    month: monthTally(logs, timeZone, month, dayKey, 0),
  };
}

export async function loadMatchAttemptHistory(
  prisma: PrismaClient,
  userId: string,
  fact: MatchAttemptFact,
): Promise<MatchAttemptHistory> {
  const held = await loadHeld(prisma, userId);
  const match = await prisma.match.findUnique({
    where: { id: fact.matchId },
    include: {
      hostUser: { include: { profile: true } },
      participants: { include: { user: { include: { profile: true } } } },
      attempts: true,
    },
  });

  if (!match) {
    return { held, passedSomeone: false, isFirstScore: false };
  }

  const timeZone = match.hostUser.profile?.timeZone ?? DEFAULT_TIME_ZONE;
  const participants = standingParticipants(match);
  const events = await loadScoringEvents(prisma, match, timeZone);
  const rules: MatchScoringRules = { scoringMode: match.scoringMode, metric: match.metric };
  const after = computeStandings(participants, events, rules);
  const beforeEvents = events.filter((event) => event.occurredAt.getTime() < fact.occurredAt.getTime());
  const before = computeStandings(participants, beforeEvents, rules);

  return {
    held,
    passedSomeone: passedSomeone(userId, before.standings, after.standings),
    isFirstScore: isFirstScore(userId, events, fact.occurredAt),
  };
}

export async function loadMatchSettledHistory(
  prisma: PrismaClient,
  userId: string,
  fact: MatchSettledFact,
): Promise<MatchSettledHistory | null> {
  const match = await prisma.match.findUnique({
    where: { id: fact.matchId },
    include: {
      hostUser: { include: { profile: true } },
      participants: { include: { user: { include: { profile: true } } } },
      attempts: true,
      parentMatch: { select: { winnerUserId: true, status: true } },
    },
  });

  if (!match || match.status !== 'completed') {
    return null;
  }

  const [held, timeZone] = await Promise.all([
    loadHeld(prisma, userId),
    loadTimeZone(prisma, userId),
  ]);
  const contestZone = match.hostUser.profile?.timeZone ?? DEFAULT_TIME_ZONE;
  const participants = standingParticipants(match);
  const events = await loadScoringEvents(prisma, match, contestZone);
  const rules: MatchScoringRules = { scoringMode: match.scoringMode, metric: match.metric };
  const acceptedAtByUser = new Map<string, Date>();
  for (const row of match.participants) {
    if (row.acceptedAt) {
      acceptedAtByUser.set(row.userId, row.acceptedAt);
    }
  }

  const honors = computeMatchHonors({
    participants,
    events,
    attempts: match.attempts.map((attempt) => {
      const occurredAt = attempt.performedAt ?? attempt.recordedAt;
      return {
        userId: attempt.userId,
        count: attempt.count,
        durationSeconds: attempt.durationSeconds,
        dayKey: dayKeyFor(contestZone, occurredAt),
        occurredAt,
      };
    }),
    rules,
    startsAt: match.startsAt,
    endsAt: match.endsAt,
    acceptedAtByUser,
  });

  const accepted = match.participants.filter((row) => row.acceptedAt !== null);
  const settledAt = match.settledAt ?? match.endsAt;
  const month = dayKeyFor(timeZone, settledAt).slice(0, 7);
  const contestsFinished = await countFinishedContestsInMonth(prisma, userId, timeZone, month);
  const logs = await loadActivityRows(prisma, userId);

  return {
    held,
    viewerUserId: userId,
    hostUserId: match.hostUserId,
    acceptedCount: accepted.length,
    viewerAccepted: accepted.some((row) => row.userId === userId),
    winnerUserId: match.winnerUserId,
    honorKinds: honors.filter((honor) => honor.userId === userId).map((honor) => honor.kind),
    giantSlayer: await isGiantSlayer(prisma, match.metric, userId, match.winnerUserId, accepted.map((row) => row.userId)),
    lastMinute: isLastMinute(userId, match.winnerUserId, match.endsAt, participants, events, rules),
    runItBack: isRunItBack(userId, match.winnerUserId, match.parentMatch),
    month: {
      ...monthTally(logs, timeZone, month, dayKeyFor(timeZone, settledAt), contestsFinished),
    },
  };
}

export async function loadStreakHistory(
  prisma: PrismaClient,
  userId: string,
  fact: StreakFact,
): Promise<{ history: StreakHistory; month: LimitedMonthTally }> {
  const [held, timeZone, logs] = await Promise.all([
    loadHeld(prisma, userId),
    loadTimeZone(prisma, userId),
    loadActivityRows(prisma, userId),
  ]);
  const dayKey = dayKeyFor(timeZone, fact.occurredAt);
  const month = dayKey.slice(0, 7);

  return {
    history: {
      held,
      currentStreakDays: fact.currentStreakDays,
      month,
    },
    month: monthTally(logs, timeZone, month, dayKey, 0),
  };
}

export async function loadDeckDayHistory(
  prisma: PrismaClient,
  userId: string,
  fact: DeckDayFact,
): Promise<DeckDayHistory> {
  const held = await loadHeld(prisma, userId);
  let consecutiveClearedDays = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const dayKey = shiftDayKey(fact.dayKey, -offset);
    const cleared = await dailyDeckCleared(prisma, userId, dayKey);
    if (!cleared) {
      break;
    }
    consecutiveClearedDays += 1;
  }

  return { held, consecutiveClearedDays };
}

export async function dailyDeckCleared(
  prisma: PrismaClient,
  userId: string,
  dayKey: string,
): Promise<boolean> {
  const daily = await prisma.userChallenge.findMany({
    where: { userId, frequency: 'daily', periodKey: dayKey },
    select: { status: true },
  });

  if (daily.length === 0) {
    return false;
  }

  return daily.every((row) => row.status === 'completed');
}

export async function loadActivityRows(prisma: PrismaClient, userId: string): Promise<ActivityRow[]> {
  return prisma.deviceActivityLog.findMany({
    where: { userId },
    select: {
      id: true,
      metric: true,
      source: true,
      count: true,
      durationSeconds: true,
      distanceMeters: true,
      endedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });
}

function occurredAt(row: ActivityRow): Date {
  return row.endedAt ?? row.createdAt;
}

function previousBests(logs: ActivityRow[], fact: CameraSetFact): Map<string, number> {
  const bests = new Map<string, number>();

  for (const row of logs) {
    if (row.id === fact.sourceId) {
      continue;
    }
    const amount = strengthAmount({
      metric: row.metric,
      source: row.source,
      count: row.count ?? 0,
      durationSeconds: row.durationSeconds ?? 0,
      distanceMeters: row.distanceMeters ?? 0,
    });
    if (amount === null || amount <= 0) {
      continue;
    }
    const current = bests.get(row.metric) ?? 0;
    if (amount > current) {
      bests.set(row.metric, amount);
    }
  }

  return bests;
}

function personalBestMetricsToday(
  logs: ActivityRow[],
  timeZone: string,
  dayKey: string,
): Set<string> {
  const bestBefore = new Map<string, number>();
  const bestToday = new Map<string, number>();

  for (const row of logs) {
    const amount = strengthAmount({
      metric: row.metric,
      source: row.source,
      count: row.count ?? 0,
      durationSeconds: row.durationSeconds ?? 0,
      distanceMeters: row.distanceMeters ?? 0,
    });
    if (amount === null || amount <= 0) {
      continue;
    }

    const rowDay = dayKeyFor(timeZone, occurredAt(row));
    if (rowDay < dayKey) {
      const current = bestBefore.get(row.metric) ?? 0;
      if (amount > current) {
        bestBefore.set(row.metric, amount);
      }
      continue;
    }

    if (rowDay === dayKey) {
      const current = bestToday.get(row.metric) ?? 0;
      if (amount > current) {
        bestToday.set(row.metric, amount);
      }
    }
  }

  const metrics = new Set<string>();
  for (const [metric, todayBest] of bestToday) {
    if (todayBest > (bestBefore.get(metric) ?? 0)) {
      metrics.add(metric);
    }
  }

  return metrics;
}

export function monthTally(
  logs: ActivityRow[],
  timeZone: string,
  month: string,
  dayKey: string,
  contestsFinished: number,
): LimitedMonthTally {
  const setDayKeys = new Set<string>();
  let setCount = 0;
  let burpees = 0;
  let sitUps = 0;
  let plankSeconds = 0;
  let walkMeters = 0;
  let pushupsOnDay = 0;

  for (const row of logs) {
    if (!isCountedSet(row.source, row.metric)) {
      continue;
    }

    const at = occurredAt(row);
    const rowDay = dayKeyFor(timeZone, at);
    if (rowDay.slice(0, 7) !== month) {
      continue;
    }

    setCount += 1;
    setDayKeys.add(rowDay);

    if (row.metric === 'burpees' && row.source === 'in_app_pose') {
      burpees += row.count ?? 0;
    }
    if (row.metric === 'sit_ups' && row.source === 'in_app_pose') {
      sitUps += row.count ?? 0;
    }
    if (row.metric === 'plank' && row.source === 'in_app_pose') {
      plankSeconds += row.durationSeconds ?? 0;
    }
    if (row.metric === 'walk' && row.source === 'in_app_gps') {
      walkMeters += row.distanceMeters ?? 0;
    }
    if (row.metric === 'pushups' && row.source === 'in_app_pose' && rowDay === dayKey) {
      pushupsOnDay += row.count ?? 0;
    }
  }

  return {
    month,
    setCount,
    playDayCount: setDayKeys.size,
    consecutiveSetDays: consecutiveDaysEnding(setDayKeys, dayKey),
    burpees,
    sitUps,
    plankSeconds,
    walkMeters,
    pushupsOnDay,
    setDaysInMonth: setDayKeys.size,
    daysInMonth: daysInMonth(month),
    contestsFinished,
  };
}

function consecutiveDaysEnding(dayKeys: ReadonlySet<string>, endDayKey: string): number {
  let count = 0;
  let cursor = endDayKey;

  while (dayKeys.has(cursor)) {
    count += 1;
    cursor = shiftDayKey(cursor, -1);
  }

  return count;
}

function daysInMonth(month: string): number {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7));
  return new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
}

function standingParticipants(match: {
  hostUserId: string;
  participants: Array<{
    userId: string;
    acceptedAt: Date | null;
    user: { name: string; image: string | null };
  }>;
}): StandingParticipant[] {
  return match.participants.map((row) => ({
    userId: row.userId,
    displayName: row.user.name,
    image: row.user.image,
    isHost: row.userId === match.hostUserId,
    isPending: row.acceptedAt === null,
  }));
}

async function loadScoringEvents(
  prisma: PrismaClient,
  match: {
    id: string;
    scoringMode: MatchScoringRules['scoringMode'];
    metric: MatchScoringRules['metric'];
    dailyScope: 'any_challenge' | 'chosen_activity';
    startsAt: Date;
    endsAt: Date;
    hostUserId: string;
    participants: Array<{ userId: string; acceptedAt: Date | null }>;
    attempts: Array<{
      userId: string;
      count: number;
      performedAt: Date | null;
      recordedAt: Date;
    }>;
  },
  timeZone: string,
): Promise<StandingEvent[]> {
  const acceptedUserIds = match.participants
    .filter((row) => row.acceptedAt !== null)
    .map((row) => row.userId);

  if (match.scoringMode === 'days_completed') {
    const completions = await prisma.userChallenge.findMany({
      where: {
        userId: { in: acceptedUserIds },
        frequency: 'daily',
        status: 'completed',
        completedAt: { gte: match.startsAt, lte: match.endsAt },
        ...(match.dailyScope === 'chosen_activity'
          ? { challenge: { deviceMetric: match.metric as DeviceMetric } }
          : {}),
      },
      select: { userId: true, periodKey: true, completedAt: true },
    });

    return completions.flatMap((row) =>
      row.completedAt
        ? [
            {
              userId: row.userId,
              count: 1,
              dayKey: row.periodKey,
              occurredAt: row.completedAt,
            },
          ]
        : [],
    );
  }

  const attempts = match.attempts.map((attempt) => {
    const occurredAt = attempt.performedAt ?? attempt.recordedAt;
    return {
      userId: attempt.userId,
      count: attempt.count,
      dayKey: dayKeyFor(timeZone, occurredAt),
      occurredAt,
    };
  });

  if (match.metric !== 'walk') {
    return attempts;
  }

  const walks = await prisma.deviceActivityLog.findMany({
    where: {
      userId: { in: acceptedUserIds },
      metric: 'walk',
      source: { in: ['in_app_gps', 'healthkit', 'health_connect', 'pedometer'] },
      OR: [
        { endedAt: { gte: match.startsAt, lte: match.endsAt } },
        { endedAt: null, createdAt: { gte: match.startsAt, lte: match.endsAt } },
      ],
    },
    select: { userId: true, durationSeconds: true, endedAt: true, createdAt: true, externalId: true },
  });

  const walkEvents = walks.flatMap((walk) => {
    if (walk.externalId?.startsWith('match-attempt:')) {
      return [];
    }
    const minutes = Math.floor((walk.durationSeconds ?? 0) / 60);
    if (minutes < 1) {
      return [];
    }
    const occurredAt = walk.endedAt ?? walk.createdAt;
    return [
      {
        userId: walk.userId,
        count: minutes,
        dayKey: dayKeyFor(timeZone, occurredAt),
        occurredAt,
      },
    ];
  });

  return [...attempts, ...walkEvents];
}

function passedSomeone(
  userId: string,
  before: Array<{ userId: string; rank: number; score: number }>,
  after: Array<{ userId: string; rank: number; score: number }>,
): boolean {
  const beforeRank = new Map(before.map((row) => [row.userId, row]));
  const afterRank = new Map(after.map((row) => [row.userId, row]));
  const viewerAfter = afterRank.get(userId);
  const viewerBefore = beforeRank.get(userId);
  if (!viewerAfter || viewerAfter.score <= 0) {
    return false;
  }

  for (const opponent of after) {
    if (opponent.userId === userId) {
      continue;
    }
    const opponentBefore = beforeRank.get(opponent.userId);
    if (!opponentBefore || opponentBefore.score <= 0) {
      continue;
    }
    const wasBehind =
      !viewerBefore || viewerBefore.score <= 0 || viewerBefore.rank > opponentBefore.rank;
    const nowAhead = viewerAfter.rank < opponent.rank;
    if (wasBehind && nowAhead) {
      return true;
    }
  }

  return false;
}

function isFirstScore(userId: string, events: StandingEvent[], occurredAt: Date): boolean {
  const scoring = events.filter((event) => event.count > 0);
  if (scoring.length === 0) {
    return false;
  }

  let first = scoring[0];
  if (!first) {
    return false;
  }

  for (const event of scoring) {
    if (event.occurredAt.getTime() < first.occurredAt.getTime()) {
      first = event;
    }
  }

  return first.userId === userId && first.occurredAt.getTime() === occurredAt.getTime();
}

function isLastMinute(
  userId: string,
  winnerUserId: string | null,
  endsAt: Date,
  participants: StandingParticipant[],
  events: StandingEvent[],
  rules: MatchScoringRules,
): boolean {
  if (winnerUserId !== userId) {
    return false;
  }

  const cutoff = new Date(endsAt.getTime() - LAST_MINUTE_WINDOW_MS);
  const before = computeStandings(
    participants,
    events.filter((event) => event.occurredAt.getTime() <= cutoff.getTime()),
    rules,
  );
  const beforeRank = before.standings.find((row) => row.userId === userId)?.rank;
  return beforeRank !== 1;
}

async function isGiantSlayer(
  prisma: PrismaClient,
  metric: string,
  viewerUserId: string,
  winnerUserId: string | null,
  acceptedUserIds: string[],
): Promise<boolean> {
  if (winnerUserId !== viewerUserId) {
    return false;
  }

  const bests = await personalBestsForMetric(prisma, metric, acceptedUserIds);
  const viewerBest = bests.get(viewerUserId) ?? 0;
  if (viewerBest <= 0) {
    return false;
  }

  for (const opponentId of acceptedUserIds) {
    if (opponentId === viewerUserId) {
      continue;
    }
    const opponentBest = bests.get(opponentId) ?? 0;
    if (opponentBest >= viewerBest * GIANT_SLAYER_BEST_MULTIPLIER) {
      return true;
    }
  }

  return false;
}

async function personalBestsForMetric(
  prisma: PrismaClient,
  metric: string,
  userIds: string[],
): Promise<Map<string, number>> {
  const logs = await prisma.deviceActivityLog.findMany({
    where: { userId: { in: userIds }, metric: metric as DeviceMetric },
    select: {
      userId: true,
      metric: true,
      source: true,
      count: true,
      durationSeconds: true,
      distanceMeters: true,
    },
  });

  const bests = new Map<string, number>();
  for (const row of logs) {
    const amount = strengthAmount({
      metric: row.metric,
      source: row.source,
      count: row.count ?? 0,
      durationSeconds: row.durationSeconds ?? 0,
      distanceMeters: row.distanceMeters ?? 0,
    });
    if (amount === null || amount <= 0) {
      continue;
    }
    const current = bests.get(row.userId) ?? 0;
    if (amount > current) {
      bests.set(row.userId, amount);
    }
  }

  return bests;
}

function isRunItBack(
  userId: string,
  winnerUserId: string | null,
  parentMatch: { winnerUserId: string | null; status: string } | null,
): boolean {
  if (winnerUserId !== userId || !parentMatch || parentMatch.status !== 'completed') {
    return false;
  }

  return parentMatch.winnerUserId !== null && parentMatch.winnerUserId !== userId;
}

export async function countFinishedContestsInMonth(
  prisma: PrismaClient,
  userId: string,
  timeZone: string,
  month: string,
): Promise<number> {
  const matches = await prisma.match.findMany({
    where: {
      status: 'completed',
      participants: { some: { userId, acceptedAt: { not: null } } },
    },
    select: { settledAt: true, endsAt: true },
  });

  return matches.filter((match) => {
    const at = match.settledAt ?? match.endsAt;
    return dayKeyFor(timeZone, at).slice(0, 7) === month;
  }).length;
}

export type { HeldSticker };
