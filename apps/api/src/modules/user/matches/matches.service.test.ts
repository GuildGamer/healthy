import { ORPCError } from '@orpc/server';
import { describe, expect, it, vi } from 'vitest';
import { readEnvironment } from '../../shared-modules/config/index.js';
import { CrewsService } from '../crews/index.js';
import {
  MATCH_COUNT_TOO_LARGE,
  MATCH_ENDED,
  MATCH_FULL,
  MATCH_HOST_CANNOT_LEAVE,
  MATCH_NOT_HOST,
  MATCH_NOT_OPEN,
  MATCH_PERFORMED_AT_INVALID,
  MATCH_REACTION_NOT_ALLOWED,
  MATCH_SET_AFTER_END,
  MATCH_WRONG_ACTIVITY,
} from './errors/match.errors.js';
import { MatchReactionsService } from './match-reactions.service.js';
import { matchScopedClientAttemptId } from './constants/match.js';
import { MatchesService, resolvePerformedAt } from './matches.service.js';

const host = { id: 'host', email: 'host@a.co', name: 'Ada' };

async function flushDetachedNotices(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}
const guest = { id: 'guest', email: 'guest@a.co', name: 'Bee' };

function profile(userId: string, displayName: string) {
  return {
    userId,
    displayName,
    timeZone: 'Africa/Nairobi',
  };
}

function userWithProfile(userId: string, displayName: string, image: string | null = null) {
  return {
    id: userId,
    name: displayName,
    image,
    profile: profile(userId, displayName),
  };
}

type MockAttempt = {
  id: string;
  matchId: string;
  userId: string;
  count: number;
  durationSeconds: number;
  source: string;
  clientAttemptId: string;
  performedAt: Date | null;
  recordedAt: Date;
};

type MockParticipant = {
  id: string;
  matchId: string;
  userId: string;
  joinedAt: Date;
  /// Null only for a crew-seated member who has not accepted.
  acceptedAt: Date | null;
  user: ReturnType<typeof userWithProfile>;
};

type MockMatch = {
  id: string;
  hostUserId: string;
  inviteToken: string;
  title: string | null;
  metric: string;
  scoringMode: string;
  dailyScope: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  winnerUserId: string | null;
  settledAt: Date | null;
  crewId: string | null;
  parentMatchId: string | null;
  sourceUserChallengeId: string | null;
  experimentId: string | null;
  experimentVariantKey: string | null;
  firstOpenedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  hostUser: ReturnType<typeof userWithProfile>;
  participants: MockParticipant[];
  attempts: MockAttempt[];
};

function loadedMatch(overrides: Partial<MockMatch> = {}): MockMatch {
  const endsAt = new Date(Date.now() + 60 * 60 * 1000);
  return {
    id: 'm1',
    hostUserId: host.id,
    inviteToken: 'invite_token_1',
    title: null,
    metric: 'pushups',
    scoringMode: 'best_single',
    dailyScope: 'any_challenge',
    startsAt: new Date('2026-09-04T10:00:00.000Z'),
    endsAt,
    status: 'open',
    winnerUserId: null,
    settledAt: null,
    crewId: null,
    parentMatchId: null,
    sourceUserChallengeId: null,
    experimentId: null,
    experimentVariantKey: null,
    firstOpenedAt: null,
    createdAt: new Date('2026-09-04T10:00:00.000Z'),
    updatedAt: new Date('2026-09-04T10:00:00.000Z'),
    hostUser: userWithProfile(host.id, 'Ada'),
    participants: [
      {
        id: 'p1',
        matchId: 'm1',
        userId: host.id,
        joinedAt: new Date('2026-09-04T10:00:00.000Z'),
        acceptedAt: new Date('2026-09-04T10:00:00.000Z'),
        user: userWithProfile(host.id, 'Ada'),
      },
    ],
    attempts: [],
    ...overrides,
  };
}

type OpenContestWhere = {
  status?: string;
  metric?: string;
  scoringMode?: { in: string[] };
  participants?: { some: { userId: string; acceptedAt?: { not: null } } };
  id?: { not: string };
  startsAt?: { lte: Date };
};

function findStoredMatch(
  current: { match: MockMatch; matches: MockMatch[] },
  where: { id?: string; inviteToken?: string },
): MockMatch | null {
  return (
    current.matches.find(
      (row) =>
        (where.id !== undefined && row.id === where.id) ||
        (where.inviteToken !== undefined && row.inviteToken === where.inviteToken),
    ) ?? null
  );
}

function replaceStoredMatch(current: { match: MockMatch; matches: MockMatch[] }, next: MockMatch) {
  current.matches = current.matches.map((row) => (row.id === next.id ? next : row));
  if (current.match.id === next.id) {
    current.match = next;
  }
}

function matchesOpenContest(match: MockMatch, where: OpenContestWhere): boolean {
  if (where.status && match.status !== where.status) {
    return false;
  }
  if (where.metric && match.metric !== where.metric) {
    return false;
  }
  if (where.scoringMode?.in && !where.scoringMode.in.includes(match.scoringMode)) {
    return false;
  }
  if (where.id?.not && match.id === where.id.not) {
    return false;
  }
  if (where.startsAt?.lte && match.startsAt.getTime() > where.startsAt.lte.getTime()) {
    return false;
  }
  const seat = where.participants?.some;
  if (!seat) {
    return true;
  }
  return match.participants.some((row) => {
    if (row.userId !== seat.userId) {
      return false;
    }
    if (seat.acceptedAt?.not === null && row.acceptedAt === null) {
      return false;
    }
    return true;
  });
}

function createPrismaMock(match = loadedMatch(), extraMatches: MockMatch[] = []) {
  const current = { match, matches: [match, ...extraMatches] };
  const prisma = {
    current,
    user: {
      findUnique: vi.fn().mockResolvedValue({
        id: guest.id,
        createdAt: new Date(Date.now() - 60 * 60 * 1000),
      }),
    },
    userProfile: {
      findUnique: vi.fn().mockResolvedValue(profile(host.id, 'Ada')),
    },
    badgeAward: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    match: {
      findUnique: vi.fn().mockImplementation(
        async ({ where }: { where: { id?: string; inviteToken?: string } }) =>
          findStoredMatch(current, where),
      ),
      findUniqueOrThrow: vi.fn().mockImplementation(
        async ({ where }: { where: { id?: string; inviteToken?: string } }) => {
          const found = findStoredMatch(current, where);
          if (!found) {
            throw new Error('Match not found');
          }
          return found;
        },
      ),
      findMany: vi.fn().mockImplementation(async ({ where }: { where: OpenContestWhere }) =>
        current.matches.filter((row) => matchesOpenContest(row, where)).map((row) => ({ id: row.id })),
      ),
      create: vi.fn().mockResolvedValue({ id: 'm1', inviteToken: 'invite_token_1' }),
      count: vi.fn().mockImplementation(
        async ({
          where,
        }: {
          where: {
            status?: string | { not: string };
            winnerUserId?: string;
            participants: { some: { userId: string } };
          };
        }) => {
          const isParticipant = current.match.participants.some(
            (row) => row.userId === where.participants.some.userId,
          );
          if (!isParticipant) {
            return 0;
          }

          if (where.winnerUserId) {
            return current.match.status === 'completed' &&
              current.match.winnerUserId === where.winnerUserId
              ? 1
              : 0;
          }

          return current.match.status !== 'open' ? 1 : 0;
        },
      ),
      updateMany: vi.fn().mockImplementation(async ({ where, data }) => {
        const target =
          findStoredMatch(current, where ?? {}) ?? current.match;
        if (target.status !== 'open') {
          return { count: 0 };
        }

        replaceStoredMatch(current, {
          ...target,
          ...data,
        });
        return { count: 1 };
      }),
    },
    crew: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
    },
    crewMember: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    matchParticipant: {
      createMany: vi.fn().mockImplementation(async ({ data }: { data: { userId: string }[] }) => {
        replaceStoredMatch(current, {
          ...current.match,
          participants: [
            ...current.match.participants,
            ...data.map((row, index) => ({
              id: `p-crew-${index}`,
              matchId: current.match.id,
              userId: row.userId,
              joinedAt: new Date(),
              acceptedAt: null,
              user: userWithProfile(row.userId, 'Cam'),
            })),
          ],
        });
        return { count: data.length };
      }),
      updateMany: vi.fn().mockImplementation(
        async ({ where }: { where: { userId: string; matchId?: string } }) => {
          const target =
            (where.matchId
              ? current.matches.find((row) => row.id === where.matchId)
              : current.match) ?? current.match;
          replaceStoredMatch(current, {
            ...target,
            participants: target.participants.map((row) =>
              row.userId === where.userId ? { ...row, acceptedAt: new Date() } : row,
            ),
          });
          return { count: 1 };
        },
      ),
      count: vi.fn().mockImplementation(async () => current.match.participants.length),
      create: vi.fn().mockImplementation(async ({ data }: { data: { userId: string } }) => {
        replaceStoredMatch(current, {
          ...current.match,
          participants: [
            ...current.match.participants,
            {
              id: 'p-new',
              matchId: current.match.id,
              userId: data.userId,
              joinedAt: new Date(),
              acceptedAt: new Date(),
              user: userWithProfile(data.userId, 'Bee'),
            },
          ],
        });
        return { id: 'p-new' };
      }),
      findMany: vi
        .fn()
        .mockImplementation(
          async ({ where }: { where: { userId: string; match?: { status?: string } } }) =>
            current.matches.flatMap((match) =>
              match.participants
                .filter((row) => row.userId === where.userId)
                .filter(() => !where.match?.status || match.status === where.match.status)
                .map((row) => ({ ...row, match })),
            ),
        ),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    matchAttempt: {
      findUnique: vi.fn().mockImplementation(
        async ({
          where,
        }: {
          where: {
            matchId_userId_clientAttemptId?: {
              matchId: string;
              userId: string;
              clientAttemptId: string;
            };
          };
        }) => {
          const key = where.matchId_userId_clientAttemptId;
          if (!key) {
            return null;
          }
          const stored = current.matches.find((row) => row.id === key.matchId);
          return (
            stored?.attempts.find(
              (row) =>
                row.matchId === key.matchId &&
                row.userId === key.userId &&
                row.clientAttemptId === key.clientAttemptId,
            ) ?? null
          );
        },
      ),
      create: vi.fn().mockImplementation(
        async ({
          data,
        }: {
          data: {
            matchId: string;
            userId: string;
            count: number;
            durationSeconds: number;
            source: string;
            clientAttemptId: string;
            performedAt?: Date | null;
          };
        }) => {
          const stored = current.matches.find((row) => row.id === data.matchId) ?? current.match;
          const duplicate = stored.attempts.find(
            (row) =>
              row.userId === data.userId && row.clientAttemptId === data.clientAttemptId,
          );
          if (duplicate) {
            const error = Object.assign(new Error('Unique constraint'), { code: 'P2002' });
            throw error;
          }
          const id = `a${stored.attempts.length + 1}`;
          replaceStoredMatch(current, {
            ...stored,
            attempts: [
              ...stored.attempts,
              {
                id,
                matchId: stored.id,
                userId: data.userId,
                count: data.count,
                durationSeconds: data.durationSeconds,
                source: data.source,
                clientAttemptId: data.clientAttemptId,
                performedAt: data.performedAt ?? null,
                recordedAt: new Date(),
              },
            ],
          });
          return { id };
        },
      ),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findMany: vi.fn().mockImplementation(
        async ({
          where,
        }: {
          where: { matchId: string; userId: string };
        }) => {
          const stored = current.matches.find((row) => row.id === where.matchId) ?? current.match;
          return stored.attempts
            .filter((row) => row.matchId === where.matchId && row.userId === where.userId)
            .map((row) => ({
              ...row,
              proofClips: [],
            }));
        },
      ),
    },
    matchReaction: {
      createMany: vi.fn().mockResolvedValue({ count: 1 }),
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    userChallenge: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
    },
    deviceActivityLog: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({ id: 'log-1' }),
    },
    proofClip: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    analyticsEvent: {
      create: vi.fn().mockResolvedValue({ id: 'evt1' }),
    },
    $transaction: vi.fn(
      async (work: ((tx: typeof prisma) => Promise<unknown>) | Promise<unknown>[]) =>
        Array.isArray(work) ? Promise.all(work) : work(prisma),
    ),
  };
  return prisma;
}

const websiteUrl = 'https://gethealthyapp.com';

function createNotifierSpy() {
  return { notifySeated: vi.fn().mockResolvedValue(undefined) };
}

function createInviteAcceptedSpy() {
  return { notifyHost: vi.fn().mockResolvedValue(undefined) };
}

function createBoardMoveSpy() {
  return { notifyParticipants: vi.fn().mockResolvedValue(undefined) };
}

function createReactionNotifierSpy() {
  return { notify: vi.fn().mockResolvedValue(undefined) };
}

function createAnalyticsSpy() {
  return { track: vi.fn().mockResolvedValue({ ok: true as const }) };
}

function createStreakSpy() {
  return {
    recordActiveDay: vi.fn(async () => ({ currentStreakDays: 3, advanced: true })),
    announceMilestone: vi.fn(async () => undefined),
  };
}

function createMatchSettledSpy() {
  return { notifyParticipants: vi.fn().mockResolvedValue(undefined) };
}

function createChallengesSpy() {
  return {
    creditMeasuredActivity: vi.fn(async () => [] as string[]),
  };
}

function createBadgesSpy() {
  return {
    evaluateQuiet: vi.fn(async (_userId: string, _fact: { kind: string }) => undefined),
    evaluateSettledMatch: vi.fn(async () => undefined),
  };
}

function createService(
  prisma: ReturnType<typeof createPrismaMock>,
  notifier: ReturnType<typeof createNotifierSpy> = createNotifierSpy(),
  analytics: ReturnType<typeof createAnalyticsSpy> = createAnalyticsSpy(),
  inviteAccepted: ReturnType<typeof createInviteAcceptedSpy> = createInviteAcceptedSpy(),
  boardMove: ReturnType<typeof createBoardMoveSpy> = createBoardMoveSpy(),
  reactionNotifier: ReturnType<typeof createReactionNotifierSpy> = createReactionNotifierSpy(),
  streak: ReturnType<typeof createStreakSpy> = createStreakSpy(),
  matchSettled: ReturnType<typeof createMatchSettledSpy> = createMatchSettledSpy(),
  challenges: ReturnType<typeof createChallengesSpy> = createChallengesSpy(),
  badges: ReturnType<typeof createBadgesSpy> = createBadgesSpy(),
): MatchesService {
  return new MatchesService(
    prisma as never,
    readEnvironment({ WEBSITE_URL: websiteUrl }),
    new CrewsService(prisma as never),
    notifier as never,
    analytics as never,
    inviteAccepted as never,
    boardMove as never,
    new MatchReactionsService(prisma as never),
    reactionNotifier as never,
    streak as never,
    matchSettled as never,
    challenges as never,
    badges as never,
  );
}

function completion(userId: string, periodKey: string, completedAt: string) {
  return { userId, periodKey, completedAt: new Date(completedAt) };
}

function walkLog(userId: string, durationSeconds: number, endedAt = '2026-09-04T11:00:00.000Z') {
  return {
    userId,
    durationSeconds,
    endedAt: new Date(endedAt),
    createdAt: new Date(endedAt),
  };
}

/** The `where` a walk contest built to read logged activity. */
function walkQueryWhere(prisma: ReturnType<typeof createPrismaMock>) {
  const [call] = prisma.deviceActivityLog.findMany.mock.calls;
  return (
    call?.[0] as {
      where: {
        userId: { in: string[] };
        source: { in: string[] };
        AND?: Array<{
          OR: Array<
            | { externalId: null }
            | { NOT: { externalId: { startsWith: string } } }
          >;
        }>;
      };
    }
  ).where;
}

function twoPersonMatch(overrides: Partial<MockMatch> = {}) {
  return loadedMatch({
    participants: [
      {
        id: 'p1',
        matchId: 'm1',
        userId: host.id,
        joinedAt: new Date(),
        acceptedAt: new Date(),
        user: userWithProfile(host.id, 'Ada'),
      },
      {
        id: 'p2',
        matchId: 'm1',
        userId: guest.id,
        joinedAt: new Date(),
        acceptedAt: new Date(),
        user: userWithProfile(guest.id, 'Bee'),
      },
    ],
    ...overrides,
  });
}

function siblingMatch(id: string, overrides: Partial<MockMatch> = {}): MockMatch {
  return twoPersonMatch({
    id,
    inviteToken: `invite_${id}`,
    participants: [
      {
        id: `${id}-p1`,
        matchId: id,
        userId: host.id,
        joinedAt: new Date(),
        acceptedAt: new Date(),
        user: userWithProfile(host.id, 'Ada'),
      },
      {
        id: `${id}-p2`,
        matchId: id,
        userId: guest.id,
        joinedAt: new Date(),
        acceptedAt: new Date(),
        user: userWithProfile(guest.id, 'Bee'),
      },
    ],
    ...overrides,
  });
}

function storedMatch(prisma: ReturnType<typeof createPrismaMock>, matchId: string): MockMatch {
  const match = prisma.current.matches.find((row) => row.id === matchId);
  if (!match) {
    throw new Error(`Missing match ${matchId}`);
  }
  return match;
}

describe('MatchesService', () => {
  it('rejects unauthenticated callers', async () => {
    const service = createService(createPrismaMock());

    await expect(service.preview(null, 'invite_token_1')).rejects.toBeInstanceOf(ORPCError);
  });

  it('returns host score and distribution fields on preview', async () => {
    const match = loadedMatch({
      parentMatchId: 'parent-1',
      experimentId: 'exp-1',
      experimentVariantKey: 'treatment',
      attempts: [
        {
          id: 'a1',
          matchId: 'm1',
          userId: host.id,
          count: 22,
          durationSeconds: 40,
          source: 'in_app_pose',
          clientAttemptId: 'fixture-a1',
          performedAt: null,
          recordedAt: new Date(),
        },
        {
          id: 'a2',
          matchId: 'm1',
          userId: host.id,
          count: 18,
          durationSeconds: 35,
          source: 'in_app_pose',
          clientAttemptId: 'fixture-a2',
          performedAt: null,
          recordedAt: new Date(),
        },
      ],
    });
    const service = createService(createPrismaMock(match));

    await expect(service.preview(guest, 'invite_token_1')).resolves.toMatchObject({
      hostScore: 22,
      parentMatchId: 'parent-1',
      experimentId: 'exp-1',
      experimentVariantKey: 'treatment',
      alreadyJoined: false,
      viewerIsHost: false,
    });
  });

  it('public preview marks first open and tracks anonymously', async () => {
    const prisma = createPrismaMock();
    const analytics = createAnalyticsSpy();
    const service = createService(prisma, createNotifierSpy(), analytics);

    await expect(service.publicPreview('invite_token_1')).resolves.toMatchObject({
      token: 'invite_token_1',
      hostDisplayName: 'Ada',
      metric: 'pushups',
      hostScore: null,
      status: 'open',
    });

    expect(prisma.match.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1', firstOpenedAt: null },
        data: expect.objectContaining({ firstOpenedAt: expect.any(Date) }),
      }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ name: 'challenge_link_opened' }),
    );
  });

  it('link_preview does not stamp firstOpenedAt or track an open', async () => {
    const prisma = createPrismaMock();
    const analytics = createAnalyticsSpy();
    const service = createService(prisma, createNotifierSpy(), analytics);

    await expect(
      service.publicPreview('invite_token_1', 'link_preview'),
    ).resolves.toMatchObject({
      token: 'invite_token_1',
      status: 'open',
    });

    expect(prisma.match.updateMany).not.toHaveBeenCalled();
    expect(analytics.track).not.toHaveBeenCalled();
  });

  it('public preview carries the host photo and the host-written title', async () => {
    const service = createService(
      createPrismaMock(
        loadedMatch({
          title: '  Push-up Sunday ',
          hostUser: userWithProfile(host.id, 'Ada', 'data:image/jpeg;base64,ada'),
        }),
      ),
    );

    await expect(service.publicPreview('invite_token_1', 'link_preview')).resolves.toMatchObject({
      hostImage: 'data:image/jpeg;base64,ada',
      title: 'Push-up Sunday',
    });
  });

  it('public preview never derives a title from the other participants', async () => {
    const service = createService(createPrismaMock(loadedMatch({ title: null })));

    await expect(service.publicPreview('invite_token_1', 'link_preview')).resolves.toMatchObject({
      hostImage: null,
      title: null,
    });
  });

  it('lets a guest join an open match under the cap', async () => {
    const prisma = createPrismaMock();
    const analytics = createAnalyticsSpy();
    const inviteAccepted = createInviteAcceptedSpy();
    const service = createService(prisma, createNotifierSpy(), analytics, inviteAccepted);

    const board = await service.join(guest, 'invite_token_1');

    expect(board.participantCount).toBe(2);
    expect(board.standings.some((row) => row.isYou)).toBe(true);
    expect(analytics.track).toHaveBeenCalledWith(
      guest,
      expect.objectContaining({ name: 'challenge_accepted' }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      guest,
      expect.objectContaining({ name: 'challenge_recipient_signed_up' }),
    );
    expect(inviteAccepted.notifyHost).toHaveBeenCalledWith({
      matchId: 'm1',
      hostUserId: host.id,
      acceptedUserId: guest.id,
      acceptedDisplayName: 'Bee',
    });
  });

  it('skips challenge_recipient_signed_up for older accounts', async () => {
    const prisma = createPrismaMock();
    prisma.user.findUnique.mockResolvedValue({
      id: guest.id,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    });
    const analytics = createAnalyticsSpy();
    const service = createService(prisma, createNotifierSpy(), analytics);

    await service.join(guest, 'invite_token_1');

    expect(analytics.track).toHaveBeenCalledWith(
      guest,
      expect.objectContaining({ name: 'challenge_accepted' }),
    );
    expect(analytics.track).not.toHaveBeenCalledWith(
      guest,
      expect.objectContaining({ name: 'challenge_recipient_signed_up' }),
    );
  });

  it('still joins when the acceptance push fails', async () => {
    const prisma = createPrismaMock();
    const inviteAccepted = createInviteAcceptedSpy();
    inviteAccepted.notifyHost.mockRejectedValue(new Error('expo down'));
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      inviteAccepted,
    );

    const board = await service.join(guest, 'invite_token_1');

    expect(board.participantCount).toBe(2);
  });

  it('returns the board when the guest is already in', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const inviteAccepted = createInviteAcceptedSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      inviteAccepted,
    );

    await expect(service.join(guest, 'invite_token_1')).resolves.toMatchObject({
      id: 'm1',
      participantCount: 2,
    });
    expect(prisma.matchParticipant.create).not.toHaveBeenCalled();
    expect(inviteAccepted.notifyHost).not.toHaveBeenCalled();
  });

  it('rejects a join once the participant cap is full', async () => {
    const participants = Array.from({ length: 25 }, (_, index) => {
      const userId = index === 0 ? host.id : `u${index}`;
      return {
        id: `p${index}`,
        matchId: 'm1',
        userId,
        joinedAt: new Date(),
        acceptedAt: new Date(),
        user: userWithProfile(userId, `P${index}`),
      };
    });
    const prisma = createPrismaMock(loadedMatch({ participants }));
    const service = createService(prisma);

    await expect(service.join(guest, 'invite_token_1')).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_FULL,
    });
  });

  it('settles an expired match on read and blocks a new set', async () => {
    const prisma = createPrismaMock(
      loadedMatch({
        endsAt: new Date('2020-01-01T00:00:00.000Z'),
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const service = createService(prisma);

    await expect(service.join(guest, 'invite_token_1')).resolves.toMatchObject({
      status: 'completed',
    });
    expect(prisma.match.updateMany).toHaveBeenCalled();

    await expect(
      service.submitAttempt(guest, {
        matchId: 'm1',
        count: 10,
        durationSeconds: 20,
        source: 'in_app_pose',
        clientAttemptId: 'attempt-test-1',
      }),
    ).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_SET_AFTER_END,
    });
  });

  it('notifies accepted members once when this call settles the contest', async () => {
    const match = loadedMatch({
      title: 'Push-up Sunday',
      endsAt: new Date('2020-01-01T00:00:00.000Z'),
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
        {
          id: 'p3',
          matchId: 'm1',
          userId: 'pending',
          joinedAt: new Date(),
          acceptedAt: null,
          user: userWithProfile('pending', 'Cam'),
        },
      ],
      attempts: [
        {
          id: 'a1',
          matchId: 'm1',
          userId: host.id,
          count: 30,
          durationSeconds: 40,
          source: 'in_app_pose',
          clientAttemptId: 'fixture-a1',
          performedAt: null,
          recordedAt: new Date('2019-12-31T12:00:00.000Z'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const matchSettled = createMatchSettledSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      createStreakSpy(),
      matchSettled,
    );

    await service.get(host, 'm1');
    await service.get(host, 'm1');

    expect(matchSettled.notifyParticipants).toHaveBeenCalledTimes(1);
    expect(matchSettled.notifyParticipants).toHaveBeenCalledWith({
      matchId: 'm1',
      contestTitle: 'Push-up Sunday',
      winnerUserId: host.id,
      winnerDisplayName: 'Ada',
      recipientUserIds: [host.id, guest.id],
      honorTitleByUserId: expect.any(Map),
    });
  });

  it('records a pose set against the match and not a habit', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const boardMove = createBoardMoveSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      boardMove,
    );

    const board = await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 18,
      durationSeconds: 40,
      source: 'in_app_pose',
      clientAttemptId: 'attempt-test-1',
    });

    expect(board.yourBestCount).toBe(18);
    expect(prisma.matchAttempt.create).toHaveBeenCalled();
    expect(prisma.proofClip.updateMany).not.toHaveBeenCalled();
    await flushDetachedNotices();
    expect(boardMove.notifyParticipants).toHaveBeenCalledWith({
      matchId: 'm1',
      attemptOrEventId: 'a1',
      actorUserId: guest.id,
      actorDisplayName: 'Bee',
      actorScoreBefore: 0,
      actorScoreAfter: 18,
      actorRank: 1,
      endsAt: board.endsAt,
      recipients: [{ userId: host.id, score: 0, rank: 2 }],
    });
  });

  it('links a proof clip to the attempt and its mirror activity log', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    prisma.deviceActivityLog.findUnique.mockResolvedValue({ id: 'log-mirror' });
    const service = createService(prisma);

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 18,
      durationSeconds: 40,
      source: 'in_app_pose',
      clientAttemptId: 'attempt-with-clip',
      proofClipId: 'clip-1',
    });

    expect(prisma.proofClip.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'clip-1',
        userId: guest.id,
        status: { in: ['reserved', 'recorded', 'ready'] },
        OR: [{ matchAttemptId: null }, { matchAttemptId: 'a1' }],
      },
      data: {
        matchAttemptId: 'a1',
        matchId: 'm1',
        deviceActivityLogId: 'log-mirror',
      },
    });
  });

  it('accepts a submit from an older client that omits clientAttemptId', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const service = createService(prisma);

    const board = await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 22,
      durationSeconds: 40,
      source: 'in_app_pose',
    });

    expect(board.yourBestCount).toBe(22);
    expect(prisma.matchAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          clientAttemptId: expect.stringMatching(/^legacy:/),
        }),
      }),
    );
  });

  it('still credits Mine when a retry finds the attempt already saved', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const challenges = createChallengesSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      createStreakSpy(),
      createMatchSettledSpy(),
      challenges,
    );
    const payload = {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose' as const,
      clientAttemptId: 'retry-set-1',
    };

    await service.submitAttempt(guest, payload);
    challenges.creditMeasuredActivity.mockClear();
    await service.submitAttempt(guest, payload);

    expect(prisma.matchAttempt.create).toHaveBeenCalledTimes(1);
    expect(challenges.creditMeasuredActivity).toHaveBeenCalledTimes(1);
  });

  it('stores performedAt and rejects one that is too old', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const service = createService(prisma);
    const performedAt = new Date(Date.now() - 60_000).toISOString();

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 18,
      durationSeconds: 40,
      source: 'in_app_pose',
      clientAttemptId: 'with-performed-at',
      performedAt,
    });

    expect(prisma.matchAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          performedAt: new Date(performedAt),
        }),
      }),
    );

    await expect(
      service.submitAttempt(guest, {
        matchId: 'm1',
        count: 18,
        durationSeconds: 40,
        source: 'in_app_pose',
        clientAttemptId: 'too-old',
        performedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    ).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_PERFORMED_AT_INVALID,
    });
  });

  it('does not double-count when the same clientAttemptId is submitted twice', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const boardMove = createBoardMoveSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      boardMove,
    );
    const payload = {
      matchId: 'm1',
      count: 35,
      durationSeconds: 60,
      source: 'in_app_pose' as const,
      clientAttemptId: 'match-attempt:m1:same-set',
    };

    const first = await service.submitAttempt(guest, payload);
    const second = await service.submitAttempt(guest, payload);

    expect(first.yourBestCount).toBe(35);
    expect(second.yourBestCount).toBe(35);
    expect(prisma.matchAttempt.create).toHaveBeenCalledTimes(1);
    await flushDetachedNotices();
    expect(boardMove.notifyParticipants).toHaveBeenCalledTimes(1);
    expect(prisma.current.match.attempts).toHaveLength(1);
  });

  it('counts a second set when the clientAttemptId differs', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
      scoringMode: 'cumulative_total',
    });
    const prisma = createPrismaMock(match);
    const service = createService(prisma);

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 35,
      durationSeconds: 60,
      source: 'in_app_pose',
      clientAttemptId: 'set-1',
    });
    const board = await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 35,
      durationSeconds: 60,
      source: 'in_app_pose',
      clientAttemptId: 'set-2',
    });

    expect(board.yourScore).toBe(70);
    expect(prisma.matchAttempt.create).toHaveBeenCalledTimes(2);
  });

  it('counts a contest set toward the member streak', async () => {
    const prisma = createPrismaMock(
      loadedMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const streak = createStreakSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      streak,
    );

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 18,
      durationSeconds: 40,
      source: 'in_app_pose',
      clientAttemptId: 'attempt-test-1',
    });

    expect(streak.recordActiveDay).toHaveBeenCalledWith(guest.id, prisma, expect.any(Date));
    expect(streak.announceMilestone).toHaveBeenCalledWith(guest.id, {
      currentStreakDays: 3,
      advanced: true,
    });
  });

  it('banks a contest set toward open Mine goals', async () => {
    const prisma = createPrismaMock(
      loadedMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const challenges = createChallengesSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      createStreakSpy(),
      createMatchSettledSpy(),
      challenges,
    );

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose',
      clientAttemptId: 'attempt-test-1',
    });

    expect(prisma.deviceActivityLog.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          userId: guest.id,
          metric: 'pushups',
          count: 30,
          externalId: 'match-attempt:a1',
          userChallengeId: null,
        }),
      }),
    );
    expect(challenges.creditMeasuredActivity).toHaveBeenCalledWith(
      guest,
      expect.objectContaining({
        metric: 'pushups',
        count: 30,
        durationSeconds: 55,
        source: 'in_app_pose',
        externalId: 'match-attempt:a1',
      }),
    );
  });

  it('credits a group set to every other open group for that activity', async () => {
    const performedAt = new Date(Date.now() - 60_000).toISOString();
    const prisma = createPrismaMock(twoPersonMatch(), [siblingMatch('m2')]);
    const challenges = createChallengesSpy();
    const badges = createBadgesSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      createStreakSpy(),
      createMatchSettledSpy(),
      challenges,
      badges,
    );

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose',
      clientAttemptId: 'set-1',
      performedAt,
      proofClipId: 'clip-1',
    });

    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(1);
    expect(storedMatch(prisma, 'm2').attempts).toEqual([
      expect.objectContaining({
        userId: guest.id,
        count: 30,
        clientAttemptId: matchScopedClientAttemptId('set-1', 'm2'),
      }),
    ]);
    expect(challenges.creditMeasuredActivity).toHaveBeenCalledTimes(1);
    expect(
      badges.evaluateQuiet.mock.calls.filter((call) => call[1]?.kind === 'camera_set'),
    ).toHaveLength(1);
    expect(prisma.proofClip.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ matchId: 'm1' }),
      }),
    );
    expect(
      prisma.proofClip.updateMany.mock.calls.some(
        (call) => (call[0] as { data?: { matchId?: string } }).data?.matchId === 'm2',
      ),
    ).toBe(false);
  });

  it('credits a group walk to every other open walk group', async () => {
    const performedAt = new Date(Date.now() - 60_000).toISOString();
    const prisma = createPrismaMock(twoPersonMatch({ metric: 'walk' }), [
      siblingMatch('m2', { metric: 'walk' }),
    ]);
    const service = createService(prisma);

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 12,
      durationSeconds: 12 * 60,
      source: 'in_app_walk',
      clientAttemptId: 'walk-1',
      performedAt,
    });

    expect(storedMatch(prisma, 'm2').attempts).toEqual([
      expect.objectContaining({
        count: 12,
        clientAttemptId: matchScopedClientAttemptId('walk-1', 'm2'),
      }),
    ]);
  });

  it('skips groups for another activity, pending seats, ended groups, and groups that started later', async () => {
    const performedAt = new Date(Date.now() - 60_000);
    const prisma = createPrismaMock(twoPersonMatch(), [
      siblingMatch('other-activity', { metric: 'squats' }),
      siblingMatch('pending', {
        participants: [
          {
            id: 'pending-p1',
            matchId: 'pending',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'pending-p2',
            matchId: 'pending',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: null,
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
      siblingMatch('ended', { status: 'completed' }),
      siblingMatch('later', { startsAt: new Date(performedAt.getTime() + 60_000) }),
    ]);
    const service = createService(prisma);

    await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose',
      clientAttemptId: 'set-1',
      performedAt: performedAt.toISOString(),
    });

    expect(storedMatch(prisma, 'other-activity').attempts).toHaveLength(0);
    expect(storedMatch(prisma, 'pending').attempts).toHaveLength(0);
    expect(storedMatch(prisma, 'ended').attempts).toHaveLength(0);
    expect(storedMatch(prisma, 'later').attempts).toHaveLength(0);
  });

  it('does not credit a pending group from a practice set', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: null,
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const service = createService(prisma);

    await expect(
      service.creditPosePractice(guest, {
        metric: 'pushups',
        count: 30,
        durationSeconds: 55,
        source: 'in_app_pose',
        clientAttemptId: 'practice-1',
      }),
    ).resolves.toEqual([]);
    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(0);
  });

  it('fills a missed sibling group on retry without duplicating the original set', async () => {
    const performedAt = new Date(Date.now() - 60_000).toISOString();
    const prisma = createPrismaMock(twoPersonMatch(), [siblingMatch('m2')]);
    const service = createService(prisma);
    const payload = {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose' as const,
      clientAttemptId: 'set-1',
      performedAt,
    };

    prisma.match.findMany.mockResolvedValueOnce([]);
    await service.submitAttempt(guest, payload);
    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(1);
    expect(storedMatch(prisma, 'm2').attempts).toHaveLength(0);

    await service.submitAttempt(guest, payload);
    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(1);
    expect(storedMatch(prisma, 'm2').attempts).toHaveLength(1);

    await service.submitAttempt(guest, payload);
    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(1);
    expect(storedMatch(prisma, 'm2').attempts).toHaveLength(1);
  });

  it('keeps the original group set when a sibling group cannot take it', async () => {
    const performedAt = new Date(Date.now() - 60_000).toISOString();
    const prisma = createPrismaMock(twoPersonMatch(), [
      siblingMatch('m2', { endsAt: new Date(Date.now() - 60_000) }),
    ]);
    const service = createService(prisma);

    const board = await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 30,
      durationSeconds: 55,
      source: 'in_app_pose',
      clientAttemptId: 'set-1',
      performedAt,
    });

    expect(board.yourBestCount).toBe(30);
    expect(storedMatch(prisma, 'm1').attempts).toHaveLength(1);
  });

  it('skips Mine credit when a practice set is only filling contest boards', async () => {
    const prisma = createPrismaMock(
      loadedMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const challenges = createChallengesSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      createBoardMoveSpy(),
      createReactionNotifierSpy(),
      createStreakSpy(),
      createMatchSettledSpy(),
      challenges,
    );

    await service.submitAttempt(
      guest,
      {
        matchId: 'm1',
        count: 30,
        durationSeconds: 55,
        source: 'in_app_pose',
        clientAttemptId: 'attempt-test-1',
      },
      { isCreditedCopy: true },
    );

    expect(prisma.deviceActivityLog.upsert).not.toHaveBeenCalled();
    expect(challenges.creditMeasuredActivity).not.toHaveBeenCalled();
  });

  it('reads the live display name and profile image on the board', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada', 'data:image/jpeg;base64,ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'OldBee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const service = createService(prisma);

    // Rename after join — the board must not keep the join-time string.
    const guestSeat = match.participants.find((row) => row.userId === guest.id);
    if (guestSeat) {
      guestSeat.user = userWithProfile(guest.id, 'NewBee', 'data:image/jpeg;base64,bee');
    }

    const board = await service.get(host, 'm1');

    expect(board.standings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: host.id,
          displayName: 'Ada',
          image: 'data:image/jpeg;base64,ada',
        }),
        expect.objectContaining({
          userId: guest.id,
          displayName: 'NewBee',
          image: 'data:image/jpeg;base64,bee',
        }),
      ]),
    );
  });

  it('keeps the attempt when the board-move push fails', async () => {
    const match = loadedMatch({
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date(),
          acceptedAt: new Date(),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    const boardMove = createBoardMoveSpy();
    boardMove.notifyParticipants.mockRejectedValue(new Error('expo down'));
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      createInviteAcceptedSpy(),
      boardMove,
    );

    const board = await service.submitAttempt(guest, {
      matchId: 'm1',
      count: 18,
      durationSeconds: 40,
      source: 'in_app_pose',
      clientAttemptId: 'attempt-test-1',
    });

    expect(board.yourScore).toBe(18);
    expect(prisma.matchAttempt.create).toHaveBeenCalled();
  });

  // The capture has to match what the contest is scored on, or a walk becomes
  // reps and a contest is won with the wrong activity.
  it('refuses a walk logged into a push-up contest', async () => {
    const prisma = createPrismaMock(loadedMatch({ metric: 'pushups' }));
    const service = createService(prisma);

    await expect(
      service.submitAttempt(host, {
        matchId: 'm1',
        count: 30,
        durationSeconds: 1_800,
        source: 'in_app_walk',
        clientAttemptId: 'attempt-test-1',
      }),
    ).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_WRONG_ACTIVITY,
    });
    expect(prisma.matchAttempt.create).not.toHaveBeenCalled();
  });

  it('refuses a score beyond what the activity can produce', async () => {
    const prisma = createPrismaMock(loadedMatch({ metric: 'walk' }));
    const service = createService(prisma);

    await expect(
      service.submitAttempt(host, {
        matchId: 'm1',
        // Minutes, so more than a day of walking in one attempt.
        count: 5_000,
        durationSeconds: 3_600,
        source: 'in_app_walk',
        clientAttemptId: 'attempt-test-1',
      }),
    ).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_COUNT_TOO_LARGE,
    });
    expect(prisma.matchAttempt.create).not.toHaveBeenCalled();
  });

  it('lists a joined match for the guest under the host name', async () => {
    const prisma = createPrismaMock(loadedMatch());
    const service = createService(prisma);

    await service.join(guest, 'invite_token_1');

    await expect(service.listMine(guest)).resolves.toMatchObject({
      live: [{ id: 'm1', title: 'vs Ada' }],
      ended: [],
    });
    await expect(service.listMine(host)).resolves.toMatchObject({
      live: [{ id: 'm1', title: 'vs Bee' }],
    });
  });

  describe('listLive', () => {
    it('lists an open group with its standings', async () => {
      const service = createService(createPrismaMock(twoPersonMatch()));

      await expect(service.listLive(host)).resolves.toMatchObject([
        { id: 'm1', status: 'open', title: 'vs Bee' },
      ]);
    });

    it('never loads a finished group', async () => {
      const prisma = createPrismaMock(twoPersonMatch({ status: 'completed' }));
      const service = createService(prisma);

      await expect(service.listLive(host)).resolves.toEqual([]);
      expect(prisma.matchParticipant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: host.id, match: { status: 'open' } } }),
      );
    });

    it('settles an overdue group and leaves it off the deck', async () => {
      const prisma = createPrismaMock(
        twoPersonMatch({ endsAt: new Date('2020-01-01T00:00:00.000Z') }),
      );
      const service = createService(prisma);

      await expect(service.listLive(host)).resolves.toEqual([]);
      expect(prisma.match.updateMany).toHaveBeenCalled();
    });

    it('rejects a signed-out caller', async () => {
      const service = createService(createPrismaMock(twoPersonMatch()));

      await expect(service.listLive(null)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    });
  });

  describe('pastSummary', () => {
    it('counts ended groups and declared wins without loading sets', async () => {
      const prisma = createPrismaMock(
        twoPersonMatch({ status: 'completed', winnerUserId: host.id }),
      );
      const service = createService(prisma);

      await expect(service.pastSummary(host)).resolves.toEqual({ endedCount: 1, wonCount: 1 });
      expect(prisma.matchAttempt.findMany).not.toHaveBeenCalled();
      expect(prisma.matchParticipant.findMany).not.toHaveBeenCalled();
    });

    it('does not count an open group, or a win for someone else', async () => {
      const open = createService(createPrismaMock(twoPersonMatch()));
      await expect(open.pastSummary(host)).resolves.toEqual({ endedCount: 0, wonCount: 0 });

      const lost = createService(
        createPrismaMock(twoPersonMatch({ status: 'completed', winnerUserId: guest.id })),
      );
      await expect(lost.pastSummary(host)).resolves.toEqual({ endedCount: 1, wonCount: 0 });
    });

    it('rejects a signed-out caller', async () => {
      const service = createService(createPrismaMock(twoPersonMatch()));

      await expect(service.pastSummary(null)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    });
  });

  it('lists the roster and the latest move by someone else', async () => {
    const movedAt = new Date();
    const prisma = createPrismaMock(
      twoPersonMatch({
        attempts: [
          {
            id: 'a-guest',
            matchId: 'm1',
            userId: guest.id,
            count: 20,
            durationSeconds: 60,
            source: 'in_app_pose',
            clientAttemptId: 'fixture-a-guest',
            performedAt: null,
            recordedAt: movedAt,
          },
        ],
      }),
    );
    const service = createService(prisma);

    const hostList = await service.listMine(host);
    const guestList = await service.listMine(guest);

    expect(hostList.live[0]).toMatchObject({
      roster: [
        { displayName: 'Bee', score: 20, rank: 1, isYou: false },
        { displayName: 'Ada', score: 0, rank: 2, isYou: true },
      ],
      lastMove: { displayName: 'Bee', image: null, movedAt: movedAt.toISOString() },
    });
    expect(guestList.live[0]?.lastMove).toBeNull();
  });

  describe('today and reactions', () => {
    function guestScoredToday() {
      return twoPersonMatch({
        attempts: [
          {
            id: 'a-guest',
            matchId: 'm1',
            userId: guest.id,
            count: 12,
            durationSeconds: 40,
            source: 'in_app_pose',
            clientAttemptId: 'fixture-a-guest',
            performedAt: null,
            recordedAt: new Date(),
          },
        ],
      });
    }

    it('lights whoever moved the board today, and nobody else', async () => {
      const service = createService(createPrismaMock(guestScoredToday()));

      const board = await service.get(host, 'm1');

      expect(board.standings.find((row) => row.userId === guest.id)?.doneToday).toBe(true);
      expect(board.standings.find((row) => row.userId === host.id)?.doneToday).toBe(false);
    });

    it('cheers someone done today, and pushes only for the first tap', async () => {
      const prisma = createPrismaMock(guestScoredToday());
      const reactionNotifier = createReactionNotifierSpy();
      const service = createService(
        prisma,
        undefined,
        undefined,
        undefined,
        undefined,
        reactionNotifier,
      );
      const cheer = { matchId: 'm1', toUserId: guest.id, kind: 'cheer' as const };

      await service.react(host, cheer);
      prisma.matchReaction.createMany.mockResolvedValueOnce({ count: 0 });
      await service.react(host, cheer);

      expect(prisma.matchReaction.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ fromUserId: host.id, toUserId: guest.id, kind: 'cheer' })],
        skipDuplicates: true,
      });
      await flushDetachedNotices();
      expect(reactionNotifier.notify).toHaveBeenCalledTimes(1);
      expect(reactionNotifier.notify).toHaveBeenCalledWith(
        expect.objectContaining({ senderName: 'Ada', kind: 'cheer', toUserId: guest.id }),
      );
    });

    it('refuses a tap that does not fit the member', async () => {
      const service = createService(createPrismaMock(guestScoredToday()));

      await expect(
        service.react(host, { matchId: 'm1', toUserId: guest.id, kind: 'nudge' }),
      ).rejects.toMatchObject({ message: MATCH_REACTION_NOT_ALLOWED });
      await expect(
        service.react(guest, { matchId: 'm1', toUserId: host.id, kind: 'cheer' }),
      ).rejects.toMatchObject({ message: MATCH_REACTION_NOT_ALLOWED });
      await expect(
        service.react(host, { matchId: 'm1', toUserId: host.id, kind: 'nudge' }),
      ).rejects.toMatchObject({ message: MATCH_REACTION_NOT_ALLOWED });
    });

    it('never lets anyone nudge a seat that has not accepted', async () => {
      const match = twoPersonMatch();
      const pendingGuest = { ...match.participants[1]!, acceptedAt: null };
      const prisma = createPrismaMock({
        ...match,
        participants: [match.participants[0]!, pendingGuest],
      });
      const service = createService(prisma);

      await expect(
        service.react(host, { matchId: 'm1', toUserId: guest.id, kind: 'nudge' }),
      ).rejects.toMatchObject({ message: MATCH_REACTION_NOT_ALLOWED });
      expect(prisma.matchReaction.createMany).not.toHaveBeenCalled();
    });

    it('shows the viewer what they already sent today', async () => {
      const prisma = createPrismaMock(twoPersonMatch());
      const sentAt = new Date();
      prisma.matchReaction.findMany.mockImplementation(
        async ({ where }: { where: { fromUserId?: string; toUserId?: string } }) => {
          if (where.fromUserId === host.id) {
            return [{ toUserId: guest.id, kind: 'nudge', createdAt: sentAt }];
          }
          return [];
        },
      );
      const service = createService(prisma);

      const board = await service.get(host, 'm1');

      expect(board.standings.find((row) => row.userId === guest.id)?.yourReactionsToday).toEqual([
        { kind: 'nudge', sentAt: sentAt.toISOString() },
      ]);
      expect(board.standings.find((row) => row.isYou)?.yourReactionsToday).toEqual([]);
      expect(board.cheersToYouToday).toBeUndefined();
    });

    it('shows cheers and nudges the viewer received today on the board', async () => {
      const prisma = createPrismaMock(twoPersonMatch());
      const sentAt = new Date('2026-10-22T10:15:00.000Z');
      prisma.matchReaction.findMany.mockImplementation(
        async ({ where }: { where: { fromUserId?: string; toUserId?: string } }) => {
          if (where.toUserId === guest.id) {
            return [{ fromUserId: host.id, kind: 'cheer', createdAt: sentAt }];
          }
          return [];
        },
      );
      const service = createService(prisma);

      const board = await service.get(guest, 'm1');

      expect(board.cheersToYouToday).toEqual([
        { fromUserId: host.id, kind: 'cheer', sentAt: sentAt.toISOString() },
      ]);
    });

    it('still lets a cheer follow a morning nudge once they are done', async () => {
      const prisma = createPrismaMock(guestScoredToday());
      const reactionNotifier = createReactionNotifierSpy();
      const service = createService(
        prisma,
        undefined,
        undefined,
        undefined,
        undefined,
        reactionNotifier,
      );
      prisma.matchReaction.findMany.mockResolvedValue([
        { toUserId: guest.id, kind: 'nudge', createdAt: new Date() },
      ]);

      await service.react(host, { matchId: 'm1', toUserId: guest.id, kind: 'cheer' });

      expect(prisma.matchReaction.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ kind: 'cheer' })],
        skipDuplicates: true,
      });
      await flushDetachedNotices();
      expect(reactionNotifier.notify).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'cheer' }),
      );
    });

    it('lists every member with their today flag for the Groups faces', async () => {
      const service = createService(createPrismaMock(guestScoredToday()));

      const list = await service.listMine(host);

      expect(list.live[0]?.standings?.map((row) => [row.userId, row.doneToday])).toEqual([
        [guest.id, true],
        [host.id, false],
      ]);
    });
  });

  describe('day squares', () => {
    it('sends a short streak board its days and which ones each member moved', async () => {
      const startsAt = new Date(Date.now() - 2 * 86_400_000);
      const prisma = createPrismaMock(
        twoPersonMatch({
          scoringMode: 'days_completed',
          startsAt,
          endsAt: new Date(startsAt.getTime() + 7 * 86_400_000),
        }),
      );
      const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
      prisma.userChallenge.findMany.mockResolvedValue([
        completion(guest.id, todayKey, new Date().toISOString()),
      ]);
      const service = createService(prisma);

      const board = await service.get(host, 'm1');

      expect(board.dayStrip?.dayKeys.length).toBeGreaterThanOrEqual(7);
      expect(board.dayStrip?.todayKey).toBe(todayKey);
      expect(board.standings.find((row) => row.userId === guest.id)?.movedDayKeys).toEqual([
        todayKey,
      ]);
      expect(board.standings.find((row) => row.isYou)?.movedDayKeys).toEqual([]);
      expect(prisma.userChallenge.findMany).toHaveBeenCalledTimes(1);
    });

    it('draws no squares for any other way to win', async () => {
      const service = createService(createPrismaMock(twoPersonMatch()));

      const board = await service.get(host, 'm1');

      expect(board.dayStrip).toBeNull();
      expect(board.standings[0]).not.toHaveProperty('movedDayKeys');
    });
  });

  describe('leave', () => {
    it('steps a member out with their sets and taps', async () => {
      const prisma = createPrismaMock(twoPersonMatch());
      const service = createService(prisma);

      await service.leave(guest, 'm1');

      expect(prisma.matchAttempt.deleteMany).toHaveBeenCalledWith({
        where: { matchId: 'm1', userId: guest.id },
      });
      expect(prisma.matchParticipant.deleteMany).toHaveBeenCalledWith({
        where: { matchId: 'm1', userId: guest.id },
      });
      expect(prisma.matchReaction.deleteMany).toHaveBeenCalledWith({
        where: { matchId: 'm1', OR: [{ fromUserId: guest.id }, { toUserId: guest.id }] },
      });
    });

    it('keeps the host, who cancels instead', async () => {
      const service = createService(createPrismaMock(twoPersonMatch()));

      await expect(service.leave(host, 'm1')).rejects.toMatchObject({
        message: MATCH_HOST_CANNOT_LEAVE,
      });
    });
  });

  it('shows the host photo on the signed-in invite preview', async () => {
    const service = createService(
      createPrismaMock(
        loadedMatch({ hostUser: userWithProfile(host.id, 'Ada', 'https://cdn.example/ada.jpg') }),
      ),
    );

    const preview = await service.preview(guest, 'invite_token_1');

    expect(preview.hostImage).toBe('https://cdn.example/ada.jpg');
  });

  it('lets the host cancel an open match', async () => {
    const prisma = createPrismaMock(loadedMatch());
    const service = createService(prisma);

    await expect(service.cancel(host, 'm1')).resolves.toMatchObject({
      id: 'm1',
      status: 'cancelled',
      winnerUserId: null,
    });
  });

  it('rejects cancel from anyone but the host', async () => {
    const prisma = createPrismaMock(
      loadedMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const service = createService(prisma);

    await expect(service.cancel(guest, 'm1')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: MATCH_NOT_HOST,
    });
  });

  it('rejects cancel once the match is already closed', async () => {
    const prisma = createPrismaMock(loadedMatch({ status: 'completed' }));
    const service = createService(prisma);

    await expect(service.cancel(host, 'm1')).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: MATCH_NOT_OPEN,
    });
  });

  it('rejects joining a cancelled match', async () => {
    const prisma = createPrismaMock(loadedMatch({ status: 'cancelled' }));
    const service = createService(prisma);

    await expect(service.join(guest, 'invite_token_1')).rejects.toMatchObject({
      message: MATCH_ENDED,
    });
  });

  it('stores the scoring mode the host picked', async () => {
    const prisma = createPrismaMock();
    const service = createService(prisma);

    await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'days_completed',
      dailyScope: 'any_challenge',
    });

    expect(prisma.match.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ scoringMode: 'days_completed' }),
      }),
    );
  });

  it('seeds the host attempt from a completed push-up occurrence', async () => {
    const prisma = createPrismaMock();
    prisma.userChallenge.findUnique.mockResolvedValue({
      id: 'uc-1',
      userId: host.id,
      status: 'completed',
      deviceActivityLog: {
        metric: 'pushups',
        count: 27,
        durationSeconds: 45,
      },
    });
    const service = createService(prisma);

    await service.create(host, {
      window: 'today',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      sourceUserChallengeId: 'uc-1',
      experimentId: 'exp-1',
      experimentVariantKey: 'treatment',
    });

    expect(prisma.match.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sourceUserChallengeId: 'uc-1',
          experimentId: 'exp-1',
          experimentVariantKey: 'treatment',
        }),
      }),
    );
    expect(prisma.matchAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: host.id,
          count: 27,
          durationSeconds: 45,
          source: 'in_app_pose',
          clientAttemptId: 'seed:m1:host',
        }),
      }),
    );
  });

  // The metric used to ride on the Prisma column default, so every contest was
  // push-ups whatever the host picked.
  it('stores the activity the host picked', async () => {
    const prisma = createPrismaMock();
    const service = createService(prisma);

    await service.create(host, {
      window: 'week',
      metric: 'walk',
      scoringMode: 'cumulative_total',
      dailyScope: 'any_challenge',
    });

    expect(prisma.match.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ metric: 'walk' }),
      }),
    );
  });

  it('hands back an https invite a non-user can open', async () => {
    const service = createService(createPrismaMock());

    const created = await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
    });

    expect(created.match.inviteUrl).toBe(`${websiteUrl}/match/invite_token_1`);
    expect(created.invite.url).toBe(created.match.inviteUrl);
  });

  it('seats selected acquaintances pending and keeps the invite link', async () => {
    const prisma = createPrismaMock();
    prisma.matchParticipant.findMany
      .mockResolvedValueOnce([{ matchId: 'm1' }])
      .mockResolvedValueOnce([
        {
          userId: 'cam',
          joinedAt: new Date(),
          user: userWithProfile('cam', 'Cam'),
        },
      ]);
    const notifier = createNotifierSpy();
    const service = createService(prisma, notifier);

    const created = await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      participantUserIds: ['cam'],
    });

    expect(prisma.matchParticipant.createMany).toHaveBeenCalledWith({
      data: [{ matchId: 'm1', userId: 'cam', acceptedAt: null }],
    });
    expect(notifier.notifySeated).toHaveBeenCalledWith(
      expect.objectContaining({ matchId: 'm1', userIds: ['cam'] }),
    );
    expect(created.invite.url).toContain('/match/');
  });

  it('rejects seating a stranger who was never in a contest with the host', async () => {
    const prisma = createPrismaMock();
    prisma.matchParticipant.findMany.mockResolvedValue([]);
    const service = createService(prisma);

    await expect(
      service.create(host, {
        window: 'week',
        metric: 'pushups',
        scoringMode: 'best_single',
        dailyScope: 'any_challenge',
        participantUserIds: ['stranger'],
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('uses a host title on the board when provided', async () => {
    const prisma = createPrismaMock(loadedMatch({ title: 'Acme March challenge' }));
    prisma.match.create.mockImplementation(async ({ data }: { data: { title?: string | null } }) => {
      prisma.current.match = { ...prisma.current.match, title: data.title ?? null };
      return { id: 'm1', inviteToken: 'invite_token_1' };
    });
    const service = createService(prisma);

    const created = await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      title: 'Acme March challenge',
    });

    expect(created.match.title).toBe('Acme March challenge');
    expect(created.match.hostTitle).toBe('Acme March challenge');
  });

  it('seats a saved crew pending, so nobody is scored before accepting', async () => {
    const prisma = createPrismaMock();
    prisma.crew.findUnique.mockResolvedValue({
      id: 'crew-1',
      ownerUserId: host.id,
      name: 'Bee, Cam',
      ownerUser: userWithProfile(host.id, 'Ada'),
      members: [
        { userId: 'cam', leftAt: null, user: userWithProfile('cam', 'Cam') },
        // Already left, so the crew can no longer seat them.
        { userId: 'dee', leftAt: new Date(), user: userWithProfile('dee', 'Dee') },
      ],
    });
    const service = createService(prisma);

    const created = await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      crewId: 'crew-1',
    });

    expect(prisma.matchParticipant.createMany).toHaveBeenCalledWith({
      data: [{ matchId: 'm1', userId: 'cam', acceptedAt: null }],
    });

    const cam = created.match.standings.find((row) => row.userId === 'cam');
    expect(cam).toMatchObject({ isPending: true, score: 0 });
    expect(created.match.standings.find((row) => row.userId === host.id)).toMatchObject({
      isPending: false,
    });
  });

  it('tells the people it seated, and nobody else', async () => {
    const prisma = createPrismaMock();
    prisma.crew.findUnique.mockResolvedValue({
      id: 'crew-1',
      ownerUserId: host.id,
      name: 'Cam',
      ownerUser: userWithProfile(host.id, 'Ada'),
      members: [{ userId: 'cam', leftAt: null, user: userWithProfile('cam', 'Cam') }],
    });
    const notifier = createNotifierSpy();
    const service = createService(prisma, notifier);

    await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      crewId: 'crew-1',
    });

    // The host set it up; only the seated member is told.
    expect(notifier.notifySeated).toHaveBeenCalledWith(
      expect.objectContaining({ matchId: 'm1', userIds: ['cam'] }),
    );
  });

  it('still creates the contest when the push fails', async () => {
    const prisma = createPrismaMock();
    prisma.crew.findUnique.mockResolvedValue({
      id: 'crew-1',
      ownerUserId: host.id,
      name: 'Cam',
      ownerUser: userWithProfile(host.id, 'Ada'),
      members: [{ userId: 'cam', leftAt: null, user: userWithProfile('cam', 'Cam') }],
    });
    const notifier = createNotifierSpy();
    notifier.notifySeated.mockRejectedValue(new Error('expo is down'));
    const service = createService(prisma, notifier);

    const created = await service.create(host, {
      window: 'week',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
      crewId: 'crew-1',
    });

    expect(created.match.id).toBe('m1');
  });

  it('accepts a pending seat when the member opens the contest', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({
        participants: [
          {
            id: 'p1',
            matchId: 'm1',
            userId: host.id,
            joinedAt: new Date(),
            acceptedAt: new Date(),
            user: userWithProfile(host.id, 'Ada'),
          },
          {
            id: 'p2',
            matchId: 'm1',
            userId: guest.id,
            joinedAt: new Date(),
            acceptedAt: null,
            user: userWithProfile(guest.id, 'Bee'),
          },
        ],
      }),
    );
    const inviteAccepted = createInviteAcceptedSpy();
    const service = createService(
      prisma,
      createNotifierSpy(),
      createAnalyticsSpy(),
      inviteAccepted,
    );

    const board = await service.get(guest, 'm1');

    expect(board.standings.find((row) => row.userId === guest.id)).toMatchObject({
      isPending: false,
    });
    expect(inviteAccepted.notifyHost).toHaveBeenCalledWith({
      matchId: 'm1',
      hostUserId: host.id,
      acceptedUserId: guest.id,
      acceptedDisplayName: 'Bee',
    });
  });

  it('offers the crew only once a contest with other people has ended', async () => {
    const live = createService(createPrismaMock(twoPersonMatch()));
    expect((await live.get(host, 'm1')).canSaveCrew).toBe(false);

    const ended = createService(createPrismaMock(twoPersonMatch({ status: 'completed' })));
    expect((await ended.get(host, 'm1')).canSaveCrew).toBe(true);

    // A contest seated from a crew already has that roster saved.
    const fromCrew = createService(
      createPrismaMock(twoPersonMatch({ status: 'completed', crewId: 'crew-1' })),
    );
    expect((await fromCrew.get(host, 'm1')).canSaveCrew).toBe(false);
  });

  it('scores a consistency contest from finished daily occurrences', async () => {
    const prisma = createPrismaMock(twoPersonMatch({ scoringMode: 'days_completed' }));
    prisma.userChallenge.findMany.mockResolvedValue([
      completion(host.id, '2026-09-04', '2026-09-04T08:00:00.000Z'),
      completion(host.id, '2026-09-05', '2026-09-05T08:00:00.000Z'),
      completion(guest.id, '2026-09-04', '2026-09-04T09:00:00.000Z'),
    ]);
    const service = createService(prisma);

    const board = await service.get(host, 'm1');

    expect(board.yourScore).toBe(2);
    expect(board.standings.map((row) => row.score)).toEqual([2, 1]);
  });

  // The open scope is what a streak meant before a host could narrow one, so
  // it must keep reading every daily challenge.
  it('reads any daily challenge for an open streak', async () => {
    const prisma = createPrismaMock(twoPersonMatch({ scoringMode: 'days_completed' }));
    const service = createService(prisma);

    await service.get(host, 'm1');

    expect(prisma.userChallenge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.not.objectContaining({ challenge: expect.anything() }),
      }),
    );
  });

  it('reads only the contest activity for a narrowed streak', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({
        scoringMode: 'days_completed',
        dailyScope: 'chosen_activity',
        metric: 'walk',
      }),
    );
    const service = createService(prisma);

    await service.get(host, 'm1');

    expect(prisma.userChallenge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          challenge: { deviceMetric: 'walk' },
        }),
      }),
    );
  });

  it('stores the scope the host picked for a streak', async () => {
    const prisma = createPrismaMock();
    const service = createService(prisma);

    await service.create(host, {
      window: 'week',
      metric: 'walk',
      scoringMode: 'days_completed',
      dailyScope: 'chosen_activity',
    });

    expect(prisma.match.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ dailyScope: 'chosen_activity' }),
      }),
    );
  });

  it('reads no attempts for a consistency contest', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({
        scoringMode: 'days_completed',
        attempts: [
          {
            id: 'a1',
            matchId: 'm1',
            userId: guest.id,
            count: 90,
            durationSeconds: 60,
            source: 'in_app_pose',
            clientAttemptId: 'fixture-a1',
            performedAt: null,
            recordedAt: new Date('2026-09-04T10:00:00.000Z'),
          },
        ],
      }),
    );
    const service = createService(prisma);

    const board = await service.get(host, 'm1');

    expect(board.standings.every((row) => row.score === 0)).toBe(true);
  });

  it('counts every set for a cumulative contest', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({
        scoringMode: 'cumulative_total',
        attempts: [
          {
            id: 'a1',
            matchId: 'm1',
            userId: host.id,
            count: 20,
            durationSeconds: 60,
            source: 'in_app_pose',
            clientAttemptId: 'fixture-a1',
            performedAt: null,
            recordedAt: new Date('2026-09-04T10:00:00.000Z'),
          },
          {
            id: 'a2',
            matchId: 'm1',
            userId: host.id,
            count: 15,
            durationSeconds: 60,
            source: 'in_app_pose',
            clientAttemptId: 'fixture-a2',
            performedAt: null,
            recordedAt: new Date('2026-09-05T10:00:00.000Z'),
          },
        ],
      }),
    );
    const service = createService(prisma);

    const board = await service.get(host, 'm1');

    expect(board.yourScore).toBe(35);
  });

  // Nobody should have to walk twice: the daily walk challenge and a workout
  // from the health app are the same minutes the contest is asking for.
  it('scores walks the member logged outside the contest', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({ metric: 'walk', scoringMode: 'cumulative_total' }),
    );
    prisma.deviceActivityLog.findMany.mockResolvedValue([
      walkLog(host.id, 15 * 60),
      // Under a minute, which the board counts in whole minutes.
      walkLog(host.id, 40),
    ]);
    const service = createService(prisma);

    const board = await service.get(host, 'm1');

    expect(board.yourScore).toBe(15);
  });

  it('never scores a walk somebody confirmed by hand', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({ metric: 'walk', scoringMode: 'cumulative_total' }),
    );
    const service = createService(prisma);

    await service.get(host, 'm1');

    expect(walkQueryWhere(prisma).source.in).not.toContain('manual');
  });

  it('never re-scores walks mirrored from a contest attempt', async () => {
    const prisma = createPrismaMock(
      twoPersonMatch({ metric: 'walk', scoringMode: 'cumulative_total' }),
    );
    const service = createService(prisma);

    await service.get(host, 'm1');

    expect(walkQueryWhere(prisma)).toMatchObject({
      AND: [
        {
          OR: [
            { externalId: null },
            { NOT: { externalId: { startsWith: 'match-attempt:' } } },
          ],
        },
      ],
    });
  });

  it('reads no activity for a member who has not accepted', async () => {
    const seated = twoPersonMatch({
      metric: 'walk',
      scoringMode: 'cumulative_total',
      dailyScope: 'any_challenge',
    });
    const guestSeat = seated.participants[1];
    if (!guestSeat) {
      throw new Error('expected a guest seat');
    }
    seated.participants[1] = { ...guestSeat, acceptedAt: null };
    const prisma = createPrismaMock(seated);
    const service = createService(prisma);

    await service.get(host, 'm1');

    expect(walkQueryWhere(prisma).userId.in).toEqual([host.id]);
  });

  it('leaves a push-up contest scored by its own sets alone', async () => {
    const prisma = createPrismaMock(twoPersonMatch({ scoringMode: 'cumulative_total' }));
    const service = createService(prisma);

    await service.get(host, 'm1');

    // Only the push-ups from before the contest, for a member's first number.
    expect(prisma.deviceActivityLog.findMany).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ metric: 'walk' }) }),
    );
  });

  it('lists a member’s sets with a play target only for clips posted to the group', async () => {
    const performedAt = new Date('2026-09-04T11:00:00.000Z');
    const match = loadedMatch({
      attempts: [
        {
          id: 'a1',
          matchId: 'm1',
          userId: host.id,
          count: 40,
          durationSeconds: 50,
          source: 'in_app_pose',
          clientAttemptId: 'c1',
          performedAt,
          recordedAt: performedAt,
        },
      ],
      participants: [
        {
          id: 'p1',
          matchId: 'm1',
          userId: host.id,
          joinedAt: new Date('2026-09-04T10:00:00.000Z'),
          acceptedAt: new Date('2026-09-04T10:00:00.000Z'),
          user: userWithProfile(host.id, 'Ada'),
        },
        {
          id: 'p2',
          matchId: 'm1',
          userId: guest.id,
          joinedAt: new Date('2026-09-04T10:05:00.000Z'),
          acceptedAt: new Date('2026-09-04T10:05:00.000Z'),
          user: userWithProfile(guest.id, 'Bee'),
        },
      ],
    });
    const prisma = createPrismaMock(match);
    prisma.matchAttempt.findMany.mockResolvedValueOnce([
      {
        id: 'a1',
        matchId: 'm1',
        userId: host.id,
        count: 40,
        performedAt,
        recordedAt: performedAt,
        proofClips: [
          {
            id: 'clip-posted',
            code: '7KQ4M2XD',
            postedToGroupAt: performedAt,
            status: 'ready',
            audience: 'anyone',
          },
        ],
      },
      {
        id: 'a2',
        matchId: 'm1',
        userId: host.id,
        count: 12,
        performedAt,
        recordedAt: performedAt,
        proofClips: [],
      },
    ]);
    const service = createService(prisma);

    await expect(service.listMemberActivity(guest, 'm1', host.id)).resolves.toMatchObject({
      userId: host.id,
      displayName: 'Ada',
      attempts: [
        {
          attemptId: 'a1',
          count: 40,
          performedAt: performedAt.toISOString(),
          proofClipId: 'clip-posted',
          proofClip: {
            id: 'clip-posted',
            status: 'ready',
            audience: 'anyone',
            isPostedToGroup: true,
          },
        },
        {
          attemptId: 'a2',
          count: 12,
          performedAt: performedAt.toISOString(),
          proofClipId: null,
          proofClip: null,
        },
      ],
    });
  });

  it('rejects member activity from a non-participant', async () => {
    const service = createService(createPrismaMock());
    const stranger = { id: 'stranger', email: 'x@a.co', name: 'X' };

    await expect(service.listMemberActivity(stranger, 'm1', host.id)).rejects.toBeInstanceOf(
      ORPCError,
    );
  });
});

describe('resolvePerformedAt', () => {
  it('returns null when the client omitted the time', () => {
    expect(resolvePerformedAt(undefined)).toBeNull();
  });

  it('rejects a time older than seven days', () => {
    expect(() =>
      resolvePerformedAt(new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()),
    ).toThrow(ORPCError);
  });

  it('accepts a recent time', () => {
    const iso = new Date(Date.now() - 60_000).toISOString();
    expect(resolvePerformedAt(iso)?.toISOString()).toBe(iso);
  });
});
