import { Inject, Injectable } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { PRISMA } from '../../database/prisma.tokens.js';
import type { DispatchSummaryDto } from '../dto/dispatch-summary.dto.js';
import { EngagementDeliveryService } from '../engagement-delivery.service.js';
import type { EngagementSource } from '../enums/engagement-source.js';
import { EngagementPolicyService } from '../policy/engagement-policy.service.js';

export type CadencePush = {
  userId: string;
  title: string;
  body: string;
  /** Where the tap goes, in the push and in the inbox. */
  data: Record<string, string>;
  idempotencyKey: string;
  templateKey: string;
  leadChallengeId?: string;
};

/**
 * Sends reminders that are already written: at most one per person per call,
 * inside quiet hours and the shared daily limit, and only once per key. The
 * inbox row is claimed before the push so two runs cannot both send it.
 */
@Injectable()
export class CadencePushService {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    private readonly delivery: EngagementDeliveryService,
    private readonly policy: EngagementPolicyService,
  ) {}

  async send(
    source: EngagementSource,
    pushes: readonly CadencePush[],
    now: Date,
  ): Promise<DispatchSummaryDto & { claimed: CadencePush[] }> {
    if (pushes.length === 0) {
      return { dueCount: 0, sentCount: 0, suppressedCount: 0, claimed: [] };
    }

    const plans = await this.policy.cadencePlanFor(
      pushes.map((push) => push.userId),
      now,
    );
    const allowed = pushes.filter((push) => {
      const plan = plans.get(push.userId);
      return !plan || (!plan.quietNow && plan.remainingBudget >= 1);
    });

    const claimed: CadencePush[] = [];
    for (const push of allowed) {
      const created = await this.prisma.notification.createMany({
        data: [
          {
            userId: push.userId,
            kind: 'reminder' as const,
            title: push.title,
            body: push.body,
            payload: push.data,
            idempotencyKey: push.idempotencyKey,
          },
        ],
        skipDuplicates: true,
      });
      if (created.count > 0) {
        claimed.push(push);
      }
    }

    if (claimed.length === 0) {
      return {
        dueCount: pushes.length,
        sentCount: 0,
        suppressedCount: pushes.length,
        claimed,
      };
    }

    const result = await this.delivery.send({
      source,
      audience: 'all_devices',
      pushes: claimed.map((push) => ({
        userId: push.userId,
        title: push.title,
        body: push.body,
        data: push.data,
        templateKey: push.templateKey,
        leadChallengeId: push.leadChallengeId,
        collapseId: push.idempotencyKey,
      })),
    });

    return {
      dueCount: pushes.length,
      sentCount: result.sentCount,
      suppressedCount: pushes.length - claimed.length,
      claimed,
    };
  }
}
