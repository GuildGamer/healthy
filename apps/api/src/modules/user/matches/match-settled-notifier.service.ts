import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { ENVIRONMENT } from '../../shared-modules/config/config.tokens.js';
import type { Environment } from '../../shared-modules/config/environment.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { EngagementDeliveryService } from '../../shared-modules/engagement/index.js';
import type { Mailer } from '../../shared-modules/mail/mailer.js';
import { matchSettledMail } from '../../shared-modules/mail/match-settled-mail-content.js';
import { MAILER } from '../../shared-modules/mail/mail.tokens.js';
import {
  matchSettledIdempotencyKey,
  matchSettledPushCopy,
} from './constants/match-settled-notification.js';
import { matchResultOpenUrl } from './match-result-open-url.js';

export type MatchSettledNotice = {
  matchId: string;
  contestTitle: string;
  winnerUserId: string | null;
  winnerDisplayName: string | null;
  /** Accepted members only — pending seats never hear about settlement. */
  recipientUserIds: readonly string[];
  /** Primary honor title per recipient, when they earned one. */
  honorTitleByUserId?: ReadonlyMap<string, string>;
};

type RecipientRow = {
  userId: string;
  title: string;
  body: string;
  honorTitle: string | null;
  isWinner: boolean;
  idempotencyKey: string;
};

/**
 * One push and one email per accepted member when a contest settles.
 * Idempotent on (match, user) so a concurrent settle or a retried open cannot
 * ping twice. A failed push or mail never undoes settlement.
 */
@Injectable()
export class MatchSettledNotifierService {
  private readonly logger = new Logger(MatchSettledNotifierService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    private readonly delivery: EngagementDeliveryService,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  async notifyParticipants(notice: MatchSettledNotice): Promise<void> {
    if (notice.recipientUserIds.length === 0) {
      return;
    }

    const pending = await this.excludeAlreadyNotified(
      notice.matchId,
      notice.recipientUserIds,
    );
    if (pending.length === 0) {
      return;
    }

    const rows: RecipientRow[] = pending.map((userId) => {
      const honorTitle = notice.honorTitleByUserId?.get(userId) ?? null;
      const isWinner = userId === notice.winnerUserId;
      const copy = matchSettledPushCopy({
        contestTitle: notice.contestTitle,
        isWinner,
        winnerDisplayName: notice.winnerDisplayName,
        honorTitle,
      });

      return {
        userId,
        title: copy.title,
        body: copy.body,
        honorTitle,
        isWinner,
        idempotencyKey: matchSettledIdempotencyKey(notice.matchId, userId),
      };
    });

    await this.prisma.notification.createMany({
      data: rows.map((row) => ({
        userId: row.userId,
        kind: 'social' as const,
        title: row.title,
        body: row.body,
        payload: {
          matchId: notice.matchId,
          destination: 'match_result' as const,
        },
        idempotencyKey: row.idempotencyKey,
      })),
      skipDuplicates: true,
    });

    try {
      await this.delivery.send({
        source: 'match_settled',
        audience: 'group_opt_in',
        pushes: rows.map((row) => ({
          userId: row.userId,
          title: row.title,
          body: row.body,
          data: {
            matchId: notice.matchId,
            destination: 'match_result',
          },
        })),
      });
    } catch (error) {
      this.logger.error(`Could not send match_settled push for ${notice.matchId}`, error);
    }

    await this.sendSettlementEmails(notice, rows);
  }

  private async sendSettlementEmails(
    notice: MatchSettledNotice,
    rows: readonly RecipientRow[],
  ): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: rows.map((row) => row.userId) } },
      select: { id: true, email: true },
    });
    const emailByUserId = new Map(
      users
        .filter((user) => user.email.trim().length > 0)
        .map((user) => [user.id, user.email] as const),
    );

    const resultUrl = matchResultOpenUrl(
      this.environment.websiteUrl,
      notice.matchId,
    );

    for (const row of rows) {
      const to = emailByUserId.get(row.userId);
      if (!to) {
        continue;
      }

      const mail = matchSettledMail({
        contestTitle: notice.contestTitle,
        isWinner: row.isWinner,
        winnerDisplayName: notice.winnerDisplayName,
        honorTitle: row.honorTitle,
        resultUrl,
      });

      try {
        await this.mailer.sendMessage({
          to,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        });
      } catch (error) {
        this.logger.error(
          `Could not send match_settled mail for ${notice.matchId} to ${row.userId}`,
          error,
        );
      }
    }
  }

  private async excludeAlreadyNotified(
    matchId: string,
    userIds: readonly string[],
  ): Promise<string[]> {
    const existing = await this.prisma.notification.findMany({
      where: {
        idempotencyKey: {
          in: userIds.map((userId) => matchSettledIdempotencyKey(matchId, userId)),
        },
      },
      select: { idempotencyKey: true },
    });

    const sent = new Set(existing.map((row) => row.idempotencyKey));
    return userIds.filter(
      (userId) => !sent.has(matchSettledIdempotencyKey(matchId, userId)),
    );
  }
}
