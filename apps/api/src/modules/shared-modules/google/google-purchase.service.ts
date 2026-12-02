import { Inject, Injectable } from '@nestjs/common';
import {
  normalizeCountryCode,
  type MembershipCurrency,
} from '@product/contract';
import type { PrismaClient } from '@product/db';
import type { Result } from '../../../shared/types/result.js';
import { PRISMA } from '../database/prisma.tokens.js';
import { EntitlementService } from '../subscriptions/entitlement.service.js';
import { SubscriptionLifecycleService } from '../subscriptions/subscription-lifecycle.service.js';
import {
  GOOGLE_PURCHASE_ERROR_MESSAGE,
  type GooglePurchaseError,
} from './errors/google-purchase.error.js';
import { snapshotGooglePrice } from './google-price.js';
import { GOOGLE_PLAY_CLIENT } from './google.tokens.js';
import type {
  GooglePlayClient,
  GoogleSubscriptionPurchaseV2,
} from './types/google-play-client.js';

type GooglePurchaseSuccess = {
  hasMembership: boolean;
  currentPeriodEndsAt: Date | null;
};

type GooglePurchaseResult = Result<GooglePurchaseSuccess, GooglePurchaseError>;

const ACTIVE_STATES = new Set([
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
]);

@Injectable()
export class GooglePurchaseService {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(GOOGLE_PLAY_CLIENT)
    private readonly play: GooglePlayClient | null,
    private readonly lifecycle: SubscriptionLifecycleService,
    private readonly entitlements: EntitlementService,
  ) {}

  async syncForUser(
    userId: string,
    purchaseToken: string,
  ): Promise<GooglePurchaseResult> {
    if (!this.play) {
      return failure('google_disabled');
    }

    const trimmedToken = purchaseToken.trim();
    if (!trimmedToken) {
      return failure('invalid_purchase');
    }

    let purchase: GoogleSubscriptionPurchaseV2;
    try {
      purchase = await this.play.getSubscription(trimmedToken);
    } catch {
      return failure('invalid_purchase');
    }

    const lineItem = primaryLineItem(purchase);
    const productId = lineItem?.productId?.trim();
    if (!productId || !lineItem?.autoRenewingPlan) {
      return failure('invalid_purchase');
    }

    if (!ACTIVE_STATES.has(purchase.subscriptionState ?? '')) {
      return failure('purchase_not_active');
    }

    const expiresAt = lineItem.expiryTime
      ? new Date(lineItem.expiryTime)
      : null;
    if (!expiresAt || expiresAt.getTime() <= Date.now()) {
      return failure('purchase_not_active');
    }

    const product = await this.prisma.membershipProduct.findUnique({
      where: {
        provider_providerProductId: {
          provider: 'google',
          providerProductId: productId,
        },
      },
      include: { plan: { include: { prices: true } } },
    });

    if (!product) {
      return failure('product_not_configured');
    }

    const existing = await this.prisma.subscription.findUnique({
      where: {
        provider_providerSubscriptionId: {
          provider: 'google',
          providerSubscriptionId: trimmedToken,
        },
      },
      select: { userId: true },
    });

    if (existing && existing.userId !== userId) {
      return failure('subscription_linked_to_other_user');
    }

    const event = {
      provider: 'google' as const,
      providerEventId: `txn:${trimmedToken}:${purchase.latestOrderId ?? expiresAt.toISOString()}`,
      eventType: existing ? 'restore' : 'purchase',
      payload: {
        purchaseToken: trimmedToken,
        productId,
        subscriptionState: purchase.subscriptionState ?? null,
        latestOrderId: purchase.latestOrderId ?? null,
      },
    };

    if (existing) {
      const renewed = await this.lifecycle.applyRenewal({
        provider: 'google',
        providerSubscriptionId: trimmedToken,
        paidThroughAt: expiresAt,
        event,
      });

      if (!renewed.success) {
        return failure('invalid_purchase');
      }
    } else {
      const profile = await this.prisma.userProfile.findUnique({
        where: { userId },
        select: { countryCode: true },
      });
      const price = snapshotGooglePrice(
        priceFromLineItem(lineItem),
        product.plan.prices.map((row) => ({
          marketKey: row.marketKey,
          currency: row.currency as MembershipCurrency,
          amountMinor: row.amountMinor,
        })),
        normalizeCountryCode(profile?.countryCode ?? ''),
      );

      const purchased = await this.lifecycle.applyPurchase({
        userId,
        planId: product.planId,
        membershipProductId: product.id,
        provider: 'google',
        providerSubscriptionId: trimmedToken,
        providerProductId: productId,
        interval: product.plan.interval,
        currency: price.currency,
        amountMinor: price.amountMinor,
        startedAt: purchase.startTime
          ? new Date(purchase.startTime)
          : new Date(),
        currentPeriodEndsAt: expiresAt,
        autoRenewing: lineItem.autoRenewingPlan.autoRenewEnabled !== false,
        event,
      });

      if (!purchased.success) {
        if (purchased.error.code === 'duplicate_subscription') {
          return failure('duplicate_subscription');
        }

        return failure('invalid_purchase');
      }
    }

    if (
      purchase.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' &&
      this.play
    ) {
      try {
        await this.play.acknowledgeSubscription({
          purchaseToken: trimmedToken,
          productId,
        });
      } catch {
        // Phone finishTransaction still acknowledges; do not undo the grant.
      }
    }

    return { success: true, data: await this.toSuccess(userId) };
  }

  private async toSuccess(userId: string): Promise<GooglePurchaseSuccess> {
    const current = await this.entitlements.findCurrentSubscription(userId);
    const hasMembership = await this.entitlements.hasActivePremium(userId);

    return {
      hasMembership,
      currentPeriodEndsAt: current?.currentPeriodEndsAt ?? null,
    };
  }
}

function failure(code: GooglePurchaseError['code']): {
  success: false;
  error: GooglePurchaseError;
} {
  return {
    success: false,
    error: { code, message: GOOGLE_PURCHASE_ERROR_MESSAGE[code] },
  };
}

function primaryLineItem(purchase: GoogleSubscriptionPurchaseV2) {
  return purchase.lineItems?.[0] ?? null;
}

function priceFromLineItem(
  lineItem: NonNullable<ReturnType<typeof primaryLineItem>>,
): { currency?: string; priceMicros?: string | number } {
  const recurring = lineItem.autoRenewingPlan?.recurringPrice;
  if (!recurring) {
    return {};
  }

  const units = Number(recurring.units ?? 0);
  const nanos = recurring.nanos ?? 0;
  if (!Number.isFinite(units) || !Number.isFinite(nanos)) {
    return { currency: recurring.currencyCode };
  }

  const micros = units * 1_000_000 + Math.round(nanos / 1_000);
  return {
    currency: recurring.currencyCode,
    priceMicros: micros,
  };
}
