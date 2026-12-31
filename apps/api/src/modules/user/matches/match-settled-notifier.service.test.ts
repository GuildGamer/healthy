import { describe, expect, it, vi } from 'vitest';
import { MatchSettledNotifierService } from './match-settled-notifier.service.js';

function createPrismaMock(existingKeys: string[] = []) {
  return {
    notification: {
      findMany: vi
        .fn()
        .mockResolvedValue(existingKeys.map((idempotencyKey) => ({ idempotencyKey }))),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    user: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'ada', email: 'ada@example.com' },
        { id: 'bee', email: 'bee@example.com' },
      ]),
    },
  };
}

function createDelivery() {
  return {
    send: vi.fn().mockResolvedValue({
      sentCount: 1,
      messageCount: 1,
      usersWithDevice: ['bee'],
      usersWithoutDevice: [],
    }),
  };
}

function createMailer() {
  return {
    sendMessage: vi.fn().mockResolvedValue(undefined),
  };
}

function createEnvironment() {
  return { websiteUrl: 'https://beatset.tech', betterAuthUrl: 'https://api.example.com' };
}

function notice(
  overrides: Partial<{
    matchId: string;
    contestTitle: string;
    winnerUserId: string | null;
    winnerDisplayName: string | null;
    recipientUserIds: readonly string[];
  }> = {},
) {
  return {
    matchId: 'm1',
    contestTitle: 'Push-up Sunday',
    winnerUserId: 'ada',
    winnerDisplayName: 'Ada',
    recipientUserIds: ['ada', 'bee'] as readonly string[],
    ...overrides,
  };
}

describe('MatchSettledNotifierService', () => {
  it('writes winner and other copy, pushes, and emails share CTAs', async () => {
    const prisma = createPrismaMock();
    const delivery = createDelivery();
    const mailer = createMailer();
    const service = new MatchSettledNotifierService(
      prisma as never,
      delivery as never,
      mailer as never,
      createEnvironment() as never,
    );

    await service.notifyParticipants(notice());

    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: 'ada',
          title: 'You won Push-up Sunday',
          body: "Card's ready to share.",
          payload: { matchId: 'm1', destination: 'match_result' },
          idempotencyKey: 'match_settled:m1:ada',
        }),
        expect.objectContaining({
          userId: 'bee',
          title: 'Ada took the top spot',
          body: 'See your place. Share a card.',
          payload: { matchId: 'm1', destination: 'match_result' },
          idempotencyKey: 'match_settled:m1:bee',
        }),
      ],
      skipDuplicates: true,
    });
    expect(delivery.send).toHaveBeenCalledWith({
      source: 'match_settled',
      audience: 'group_opt_in',
      pushes: [
        expect.objectContaining({
          userId: 'ada',
          data: { matchId: 'm1', destination: 'match_result' },
        }),
        expect.objectContaining({
          userId: 'bee',
          data: { matchId: 'm1', destination: 'match_result' },
        }),
      ],
    });
    expect(mailer.sendMessage).toHaveBeenCalledTimes(2);
    expect(mailer.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'ada@example.com',
        subject: 'You won Push-up Sunday',
        html: expect.stringContaining('/matches/m1/result'),
      }),
    );
    expect(mailer.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'bee@example.com',
        subject: 'Ada won Push-up Sunday',
        html: expect.stringContaining('See the final board'),
      }),
    );
  });

  it('skips recipients who already have the inbox row', async () => {
    const prisma = createPrismaMock(['match_settled:m1:ada', 'match_settled:m1:bee']);
    const delivery = createDelivery();
    const mailer = createMailer();
    const service = new MatchSettledNotifierService(
      prisma as never,
      delivery as never,
      mailer as never,
      createEnvironment() as never,
    );

    await service.notifyParticipants(notice());

    expect(prisma.notification.createMany).not.toHaveBeenCalled();
    expect(delivery.send).not.toHaveBeenCalled();
    expect(mailer.sendMessage).not.toHaveBeenCalled();
  });

  it('does nothing when nobody accepted', async () => {
    const prisma = createPrismaMock();
    const delivery = createDelivery();
    const mailer = createMailer();
    const service = new MatchSettledNotifierService(
      prisma as never,
      delivery as never,
      mailer as never,
      createEnvironment() as never,
    );

    await service.notifyParticipants(notice({ recipientUserIds: [] }));

    expect(prisma.notification.findMany).not.toHaveBeenCalled();
    expect(delivery.send).not.toHaveBeenCalled();
    expect(mailer.sendMessage).not.toHaveBeenCalled();
  });
});
