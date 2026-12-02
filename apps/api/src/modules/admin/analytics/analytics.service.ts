import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminAnalyticsRangeInput,
  AdminCatalogAnalytics,
  AdminEngagementAnalytics,
  AdminGrowthAnalytics,
  AdminMarketsAnalytics,
  AdminOverviewAnalytics,
  AdminPushDeliveriesAnalytics,
  AdminRemindersAnalytics,
} from '@product/contract';
import {
  ENGAGEMENT_HOLDOUT_EXPERIMENT_KEY,
  ENGAGEMENT_HOLDOUT_VARIANT_HOLDOUT,
  ENGAGEMENT_HOLDOUT_VARIANT_TREATMENT,
} from '../../shared-modules/engagement/index.js';
import { Prisma, type PrismaClient } from '@product/db';
import {
  type AuthenticatedAdmin,
  requireAdmin,
} from '../../../shared/types/authenticated-admin.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  bucketByDay,
  countryShares,
  isDailyCountSpike,
  parseGroupNotificationToggle,
  rate,
  resolveRange,
  streakBucketKey,
} from './analytics.helpers.js';

@Injectable()
export class AdminAnalyticsService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async overview(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminOverviewAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, weekStart, now } = resolveRange(input.days);

    const [
      membersTotal,
      membersActive,
      wauCompleters,
      signups7d,
      signupsInRange,
      completionsInRange,
      occurrencesInRange,
      waitlistInRange,
      profiles,
      signupRows,
      completionRows,
      dayOneActivation,
    ] = await Promise.all([
      this.prisma.userProfile.count(),
      this.prisma.userProfile.count({ where: { deactivatedAt: null } }),
      this.distinctCompletersSince(weekStart),
      this.prisma.user.count({ where: { createdAt: { gte: weekStart } } }),
      this.prisma.user.count({ where: { createdAt: { gte: rangeStart } } }),
      this.prisma.userChallenge.count({
        where: { completedAt: { gte: rangeStart } },
      }),
      this.prisma.userChallenge.count({
        where: { createdAt: { gte: rangeStart } },
      }),
      this.prisma.waitlistEntry.count({
        where: { createdAt: { gte: rangeStart } },
      }),
      this.prisma.userProfile.findMany({
        where: { deactivatedAt: null },
        select: { countryCode: true, userId: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { createdAt: true },
      }),
      this.prisma.userChallenge.findMany({
        where: { completedAt: { gte: rangeStart } },
        select: { completedAt: true },
      }),
      this.dayOneActivationRate(),
    ]);

    const withCountry = profiles.filter((row) => row.countryCode != null).length;

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      membersActive,
      membersTotal,
      wauCompleters,
      signups7d,
      signupsInRange,
      completionsInRange,
      occurrencesInRange,
      completionRateInRange: rate(completionsInRange, occurrencesInRange),
      waitlistInRange,
      countryCaptureRate: rate(withCountry, profiles.length),
      activationRate: dayOneActivation,
      topCountries: countryShares(
        profiles.map((row) => row.countryCode),
      ).slice(0, 5),
      sparklineSignups: bucketByDay(
        signupRows.map((row) => row.createdAt),
        rangeStart,
        days,
      ),
      sparklineCompletions: bucketByDay(
        completionRows
          .map((row) => row.completedAt)
          .filter((value): value is Date => value != null),
        rangeStart,
        days,
      ),
    };
  }

  async markets(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminMarketsAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, now } = resolveRange(input.days);

    const [profiles, signupProfiles] = await Promise.all([
      this.prisma.userProfile.findMany({
        where: { deactivatedAt: null },
        select: { countryCode: true, healthCategories: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: {
          profile: { select: { countryCode: true } },
        },
      }),
    ]);

    const categoryCounts = new Map<string, number>();
    for (const profile of profiles) {
      for (const category of profile.healthCategories) {
        categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
      }
    }
    const categoryTotal = [...categoryCounts.values()].reduce(
      (sum, value) => sum + value,
      0,
    );

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      membersActive: profiles.length,
      unknownCountry: profiles.filter((row) => row.countryCode == null).length,
      countries: countryShares(profiles.map((row) => row.countryCode)),
      signupsByCountryInRange: countryShares(
        signupProfiles.map((row) => row.profile?.countryCode ?? null),
      ),
      categoryMix: [...categoryCounts.entries()]
        .map(([category, members]) => ({
          category: category as AdminMarketsAnalytics['categoryMix'][number]['category'],
          members,
          share: rate(members, categoryTotal),
        }))
        .sort((left, right) => right.members - left.members),
    };
  }

  async growth(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminGrowthAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, now } = resolveRange(input.days);

    const [
      waitlistTotal,
      waitlistInRange,
      waitlistRows,
      signupRows,
      verifiedInRange,
      profiles,
      activatedUsers,
      dayOneActivation,
    ] = await Promise.all([
      this.prisma.waitlistEntry.count(),
      this.prisma.waitlistEntry.count({
        where: { createdAt: { gte: rangeStart } },
      }),
      this.prisma.waitlistEntry.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { source: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { createdAt: true },
      }),
      this.prisma.user.count({
        where: { createdAt: { gte: rangeStart }, emailVerified: true },
      }),
      this.prisma.userProfile.findMany({
        where: { deactivatedAt: null },
        select: { countryCode: true },
      }),
      this.prisma.userChallenge.findMany({
        where: {
          completedAt: { gte: rangeStart },
        },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.dayOneActivationRate(),
    ]);

    const sourceCounts = new Map<string, number>();
    for (const row of waitlistRows) {
      const key = row.source?.trim() || 'unknown';
      sourceCounts.set(key, (sourceCounts.get(key) ?? 0) + 1);
    }

    const withCountry = profiles.filter((row) => row.countryCode != null).length;

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      waitlistTotal,
      waitlistInRange,
      waitlistBySource: [...sourceCounts.entries()]
        .map(([key, count]) => ({ key, label: key, count }))
        .sort((left, right) => right.count - left.count),
      signupsInRange: signupRows.length,
      signupsByDay: bucketByDay(
        signupRows.map((row) => row.createdAt),
        rangeStart,
        days,
      ),
      verifiedInRange,
      activationRate: dayOneActivation,
      countryCaptureRate: rate(withCountry, profiles.length),
      activatedInRange: activatedUsers.length,
    };
  }

  async engagement(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminEngagementAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, weekStart, now } = resolveRange(input.days);

    const [
      wauCompleters,
      completerRows,
      completionsInRange,
      occurrencesInRange,
      openRows,
      streakRows,
      enrollmentAgg,
      completionWithChallenge,
      leaderboardOptIn,
      membersActive,
    ] = await Promise.all([
      this.distinctCompletersSince(weekStart),
      this.prisma.userChallenge.findMany({
        where: { completedAt: { gte: rangeStart } },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.prisma.userChallenge.count({
        where: { completedAt: { gte: rangeStart } },
      }),
      this.prisma.userChallenge.count({
        where: { createdAt: { gte: rangeStart } },
      }),
      this.prisma.userChallenge.groupBy({
        by: ['status'],
        where: { status: { not: 'completed' } },
        _count: { _all: true },
      }),
      this.prisma.userProfile.findMany({
        where: { deactivatedAt: null },
        select: { currentStreakDays: true },
      }),
      this.prisma.challengeEnrollment.groupBy({
        by: ['userId'],
        where: { isActive: true },
        _count: { _all: true },
      }),
      this.prisma.userChallenge.findMany({
        where: { completedAt: { gte: rangeStart } },
        select: {
          frequency: true,
          challenge: { select: { category: true, captureKind: true } },
        },
      }),
      this.prisma.userProfile.count({
        where: { deactivatedAt: null, showOnLeaderboard: true },
      }),
      this.prisma.userProfile.count({ where: { deactivatedAt: null } }),
    ]);

    const streakMap = new Map<string, number>();
    for (const row of streakRows) {
      const key = streakBucketKey(row.currentStreakDays);
      streakMap.set(key, (streakMap.get(key) ?? 0) + 1);
    }

    const enrollmentTotal = enrollmentAgg.reduce(
      (sum, row) => sum + row._count._all,
      0,
    );

    const captureMap = new Map<string, number>();
    const frequencyMap = new Map<string, number>();
    const categoryOcc = new Map<string, { completions: number; occurrences: number }>();

    for (const row of completionWithChallenge) {
      const capture = row.challenge.captureKind;
      captureMap.set(capture, (captureMap.get(capture) ?? 0) + 1);
      frequencyMap.set(
        row.frequency,
        (frequencyMap.get(row.frequency) ?? 0) + 1,
      );
      const category = row.challenge.category;
      const current = categoryOcc.get(category) ?? {
        completions: 0,
        occurrences: 0,
      };
      current.completions += 1;
      categoryOcc.set(category, current);
    }

    const occurrenceByCategory = await this.prisma.userChallenge.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { challenge: { select: { category: true } } },
    });
    for (const row of occurrenceByCategory) {
      const category = row.challenge.category;
      const current = categoryOcc.get(category) ?? {
        completions: 0,
        occurrences: 0,
      };
      current.occurrences += 1;
      categoryOcc.set(category, current);
    }

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      wauCompleters,
      completersInRange: completerRows.length,
      completionsInRange,
      occurrencesInRange,
      completionRateInRange: rate(completionsInRange, occurrencesInRange),
      statusBreakdown: [
        ...openRows.map((row) => ({
          status: row.status,
          count: row._count._all,
        })),
        { status: 'completed' as const, count: completionsInRange },
      ],
      streakBuckets: ['0', '1–3', '4–7', '8–30', '31+'].map((label) => ({
        key: label,
        label,
        count: streakMap.get(label) ?? 0,
      })),
      averageActiveEnrollments:
        enrollmentAgg.length === 0
          ? 0
          : Math.round((enrollmentTotal / enrollmentAgg.length) * 10) / 10,
      captureKindBreakdown: [...captureMap.entries()].map(
        ([captureKind, completions]) => ({
          captureKind:
            captureKind as AdminEngagementAnalytics['captureKindBreakdown'][number]['captureKind'],
          completions,
        }),
      ),
      categoryCompletions: [...categoryOcc.entries()]
        .map(([category, stats]) => ({
          category:
            category as AdminEngagementAnalytics['categoryCompletions'][number]['category'],
          completions: stats.completions,
          occurrences: stats.occurrences,
          completionRate: rate(stats.completions, stats.occurrences),
        }))
        .sort((left, right) => right.completions - left.completions),
      frequencyBreakdown: [...frequencyMap.entries()].map(
        ([frequency, completions]) => ({
          frequency:
            frequency as AdminEngagementAnalytics['frequencyBreakdown'][number]['frequency'],
          completions,
        }),
      ),
      leaderboardOptInRate: rate(leaderboardOptIn, membersActive),
    };
  }

  async catalog(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminCatalogAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, now } = resolveRange(input.days);

    const challenges = await this.prisma.challenge.findMany({
      orderBy: [{ category: 'asc' }, { title: 'asc' }],
      include: {
        _count: {
          select: {
            enrollments: { where: { isActive: true } },
          },
        },
        assignments: {
          where: { createdAt: { gte: rangeStart } },
          select: { status: true, completedAt: true },
        },
      },
    });

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      challenges: challenges.map((challenge) => {
        const occurrencesInRange = challenge.assignments.length;
        const completionsInRange = challenge.assignments.filter(
          (row) => row.completedAt != null || row.status === 'completed',
        ).length;
        return {
          challengeId: challenge.id,
          slug: challenge.slug,
          title: challenge.title,
          category: challenge.category,
          isDefault: challenge.isDefault,
          isActive: challenge.isActive,
          activeEnrollments: challenge._count.enrollments,
          completionsInRange,
          occurrencesInRange,
          completionRateInRange: rate(completionsInRange, occurrencesInRange),
        };
      }),
    };
  }

  async reminders(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminRemindersAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, now } = resolveRange(input.days);

    const activeProfileWhere = { deactivatedAt: null, deletedAt: null } as const;

    const [
      activeEnrollments,
      enrollmentsWithReminder,
      deliveriesInRange,
      pushDevices,
      notifications,
      surpriseRows,
      activeProfiles,
      optedOutProfiles,
      settingChangedEvents,
    ] = await Promise.all([
      this.prisma.challengeEnrollment.count({ where: { isActive: true } }),
      this.prisma.challengeEnrollment.count({
        where: { isActive: true, reminders: { some: {} } },
      }),
      this.prisma.reminderDelivery.count({
        where: { sentAt: { gte: rangeStart } },
      }),
      this.prisma.pushDevice.findMany({
        where: { isActive: true },
        select: { platform: true },
      }),
      this.prisma.notification.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { readAt: true },
      }),
      this.prisma.surpriseEvidenceRequest.groupBy({
        by: ['status'],
        where: { createdAt: { gte: rangeStart } },
        _count: { _all: true },
      }),
      this.prisma.userProfile.count({ where: activeProfileWhere }),
      this.prisma.userProfile.count({
        where: { ...activeProfileWhere, groupNotificationsEnabled: false },
      }),
      this.prisma.analyticsEvent.findMany({
        where: {
          name: 'setting_changed',
          occurredAt: { gte: rangeStart },
        },
        select: { occurredAt: true, properties: true },
      }),
    ]);

    const platformMap = new Map<string, number>();
    for (const device of pushDevices) {
      const key = device.platform || 'unknown';
      platformMap.set(key, (platformMap.get(key) ?? 0) + 1);
    }

    const readCount = notifications.filter((row) => row.readAt != null).length;

    let groupNotificationsDisabledInRange = 0;
    let groupNotificationsEnabledInRange = 0;
    const disableDates: Date[] = [];
    for (const event of settingChangedEvents) {
      const toggle = parseGroupNotificationToggle(event.properties);
      if (!toggle) {
        continue;
      }
      if (toggle.disabled) {
        groupNotificationsDisabledInRange += 1;
        disableDates.push(event.occurredAt);
      } else {
        groupNotificationsEnabledInRange += 1;
      }
    }

    const disablesByDay = bucketByDay(disableDates, rangeStart, days);
    const groupNotificationsDisableSpike = isDailyCountSpike(
      disablesByDay.map((row) => row.count),
    );

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      activeEnrollments,
      enrollmentsWithReminder,
      reminderCoverage: rate(enrollmentsWithReminder, activeEnrollments),
      deliveriesInRange,
      pushDevicesActive: pushDevices.length,
      pushByPlatform: [...platformMap.entries()]
        .map(([key, count]) => ({ key, label: key, count }))
        .sort((left, right) => right.count - left.count),
      notificationsInRange: notifications.length,
      notificationsReadInRange: readCount,
      notificationReadRate: rate(readCount, notifications.length),
      surpriseEvidenceInRange: surpriseRows.map((row) => ({
        key: row.status,
        label: row.status,
        count: row._count._all,
      })),
      groupNotificationsOptedOutShare: rate(optedOutProfiles, activeProfiles),
      groupNotificationsDisabledInRange,
      groupNotificationsEnabledInRange,
      groupNotificationsDisableSpike,
    };
  }

  async pushDeliveries(
    currentAdmin: AuthenticatedAdmin | null | undefined,
    input: AdminAnalyticsRangeInput,
  ): Promise<AdminPushDeliveriesAnalytics> {
    requireAdmin(currentAdmin);
    const { days, rangeStart, now } = resolveRange(input.days);
    const twoHoursMs = 2 * 60 * 60 * 1000;

    const [
      deliveriesSent,
      uniqueUsers,
      opens,
      bySourceRows,
      holdoutSends,
      treatmentSends,
      userActiveDistinct,
      leadDeliveries,
    ] = await Promise.all([
      this.prisma.engagementDelivery.count({
        where: { sentAt: { gte: rangeStart } },
      }),
      this.prisma.engagementDelivery.findMany({
        where: { sentAt: { gte: rangeStart } },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.prisma.engagementDelivery.count({
        where: { sentAt: { gte: rangeStart }, openedAt: { not: null } },
      }),
      this.prisma.engagementDelivery.groupBy({
        by: ['source'],
        where: { sentAt: { gte: rangeStart } },
        _count: { _all: true },
      }),
      this.prisma.engagementDelivery.count({
        where: {
          sentAt: { gte: rangeStart },
          experimentKey: ENGAGEMENT_HOLDOUT_EXPERIMENT_KEY,
          variantKey: ENGAGEMENT_HOLDOUT_VARIANT_HOLDOUT,
        },
      }),
      this.prisma.engagementDelivery.count({
        where: {
          sentAt: { gte: rangeStart },
          experimentKey: ENGAGEMENT_HOLDOUT_EXPERIMENT_KEY,
          variantKey: ENGAGEMENT_HOLDOUT_VARIANT_TREATMENT,
        },
      }),
      this.prisma.analyticsEvent.findMany({
        where: {
          name: { in: ['app_opened', 'user_active'] },
          occurredAt: { gte: rangeStart },
          userId: { not: null },
        },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.prisma.engagementDelivery.findMany({
        where: {
          sentAt: { gte: rangeStart },
          leadChallengeId: { not: null },
        },
        select: {
          userId: true,
          leadChallengeId: true,
          sentAt: true,
        },
      }),
    ]);

    let startedWithin2h = 0;
    let completedWithin2h = 0;

    if (leadDeliveries.length > 0) {
      const outcomes = await this.prisma.userChallenge.findMany({
        where: {
          OR: leadDeliveries.map((delivery) => ({
            userId: delivery.userId,
            challengeId: delivery.leadChallengeId!,
          })),
        },
        select: {
          userId: true,
          challengeId: true,
          startedAt: true,
          completedAt: true,
        },
      });

      const byKey = new Map(
        outcomes.map((row) => [`${row.userId}:${row.challengeId}`, row]),
      );

      for (const delivery of leadDeliveries) {
        const row = byKey.get(
          `${delivery.userId}:${delivery.leadChallengeId}`,
        );
        if (!row) {
          continue;
        }

        const windowEnd = delivery.sentAt.getTime() + twoHoursMs;
        if (
          row.startedAt &&
          row.startedAt.getTime() >= delivery.sentAt.getTime() &&
          row.startedAt.getTime() <= windowEnd
        ) {
          startedWithin2h += 1;
        }
        if (
          row.completedAt &&
          row.completedAt.getTime() >= delivery.sentAt.getTime() &&
          row.completedAt.getTime() <= windowEnd
        ) {
          completedWithin2h += 1;
        }
      }
    }

    return {
      generatedAt: now.toISOString(),
      rangeDays: days,
      deliveriesSent,
      uniqueUsersSent: uniqueUsers.length,
      opens,
      openRate: rate(opens, deliveriesSent),
      bySource: bySourceRows
        .map((row) => ({
          key: row.source,
          label: row.source,
          count: row._count._all,
        }))
        .sort((left, right) => right.count - left.count),
      holdoutSends,
      treatmentSends,
      userActiveDistinct: userActiveDistinct.length,
      startedWithin2h,
      completedWithin2h,
      leadChallengeDeliveries: leadDeliveries.length,
    };
  }

  private async distinctCompletersSince(since: Date): Promise<number> {
    const rows = await this.prisma.userChallenge.findMany({
      where: { completedAt: { gte: since } },
      select: { userId: true },
      distinct: ['userId'],
    });
    return rows.length;
  }

  /**
   * Share of active members who did a set or joined a contest within 24 hours
   * of sign-up. Replaces the old “picked a health category” definition.
   *
   * Per-user minima come from the database so Node never holds every
   * completion, attempt, or join row.
   */
  private async dayOneActivationRate(): Promise<number> {
    const members = await this.prisma.user.findMany({
      where: { profile: { deactivatedAt: null, deletedAt: null } },
      select: { id: true, createdAt: true },
    });
    if (members.length === 0) {
      return 0;
    }

    const userIds = members.map((member) => member.id);
    const [completions, attempts, guestJoins] = await Promise.all([
      this.prisma.userChallenge.groupBy({
        by: ['userId'],
        where: {
          userId: { in: userIds },
          completedAt: { not: null },
        },
        _min: { completedAt: true },
      }),
      this.prisma.matchAttempt.groupBy({
        by: ['userId'],
        where: { userId: { in: userIds } },
        _min: { recordedAt: true },
      }),
      this.firstGuestAccepts(userIds),
    ]);

    const firstActivity = new Map<string, number>();
    const consider = (userId: string, at: Date | null | undefined) => {
      if (!at) {
        return;
      }
      const stamp = at.getTime();
      const previous = firstActivity.get(userId);
      if (previous == null || stamp < previous) {
        firstActivity.set(userId, stamp);
      }
    };

    for (const row of completions) {
      consider(row.userId, row._min.completedAt);
    }
    for (const row of attempts) {
      consider(row.userId, row._min.recordedAt);
    }
    for (const row of guestJoins) {
      consider(row.userId, row.firstAcceptedAt);
    }

    const dayMs = 24 * 60 * 60 * 1000;
    let activated = 0;
    for (const member of members) {
      const first = firstActivity.get(member.id);
      if (first != null && first - member.createdAt.getTime() < dayMs) {
        activated += 1;
      }
    }

    return rate(activated, members.length);
  }

  /**
   * Earliest accepted seat that is not the host's own. Prisma cannot compare
   * participant userId to match.hostUserId, so this stays one tagged query.
   */
  private async firstGuestAccepts(
    userIds: readonly string[],
  ): Promise<Array<{ userId: string; firstAcceptedAt: Date }>> {
    if (userIds.length === 0) {
      return [];
    }

    return this.prisma.$queryRaw<Array<{ userId: string; firstAcceptedAt: Date }>>`
      SELECT mp."userId", MIN(mp."acceptedAt") AS "firstAcceptedAt"
      FROM "match_participants" mp
      INNER JOIN "matches" m ON m.id = mp."matchId"
      WHERE mp."acceptedAt" IS NOT NULL
        AND mp."userId" <> m."hostUserId"
        AND mp."userId" IN (${Prisma.join(userIds)})
      GROUP BY mp."userId"
    `;
  }
}
