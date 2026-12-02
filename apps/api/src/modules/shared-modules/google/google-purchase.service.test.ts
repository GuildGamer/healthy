import { describe, expect, it, vi } from 'vitest';
import { EntitlementService } from '../subscriptions/entitlement.service.js';
import { SubscriptionLifecycleService } from '../subscriptions/subscription-lifecycle.service.js';
import { GooglePurchaseService } from './google-purchase.service.js';
import type { GooglePlayClient } from './types/google-play-client.js';

const product = {
  id: 'mp-google',
  planId: 'plan-month',
  plan: {
    interval: 'month' as const,
    prices: [
      { marketKey: '*', currency: 'USD', amountMinor: 399 },
      { marketKey: 'NG', currency: 'NGN', amountMinor: 120_000 },
    ],
  },
};

function activePurchase(overrides: Record<string, unknown> = {}) {
  return {
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    latestOrderId: 'GPA.1',
    startTime: '2026-12-01T00:00:00.000Z',
    lineItems: [
      {
        productId: 'com.beatset.app.premium.month',
        expiryTime: '2099-01-01T00:00:00.000Z',
        autoRenewingPlan: {
          autoRenewEnabled: true,
          recurringPrice: {
            currencyCode: 'USD',
            units: '3',
            nanos: 990_000_000,
          },
        },
      },
    ],
    ...overrides,
  };
}

describe('GooglePurchaseService', () => {
  it('returns google_disabled when Play is not configured', async () => {
    const service = new GooglePurchaseService(
      {} as never,
      null,
      {} as SubscriptionLifecycleService,
      {} as EntitlementService,
    );

    await expect(service.syncForUser('u1', 'token')).resolves.toEqual({
      success: false,
      error: {
        code: 'google_disabled',
        message: 'Google Play membership is not available yet',
      },
    });
  });

  it('grants membership for an active purchase token', async () => {
    const play: GooglePlayClient = {
      getSubscription: vi.fn().mockResolvedValue(activePurchase()),
      acknowledgeSubscription: vi.fn().mockResolvedValue(undefined),
      verifyPushAuth: vi.fn(),
    };
    const prisma = {
      membershipProduct: {
        findUnique: vi.fn().mockResolvedValue(product),
      },
      subscription: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      userProfile: {
        findUnique: vi.fn().mockResolvedValue({ countryCode: 'US' }),
      },
    };
    const lifecycle = {
      applyPurchase: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'sub-1' },
      }),
      applyRenewal: vi.fn(),
    };
    const entitlements = {
      findCurrentSubscription: vi.fn().mockResolvedValue({
        currentPeriodEndsAt: new Date('2099-01-01T00:00:00.000Z'),
      }),
      hasActivePremium: vi.fn().mockResolvedValue(true),
    };

    const service = new GooglePurchaseService(
      prisma as never,
      play,
      lifecycle as unknown as SubscriptionLifecycleService,
      entitlements as unknown as EntitlementService,
    );

    const result = await service.syncForUser('u1', 'token-1');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.hasMembership).toBe(true);
    }
    expect(lifecycle.applyPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        provider: 'google',
        providerSubscriptionId: 'token-1',
        providerProductId: 'com.beatset.app.premium.month',
        amountMinor: 399,
        currency: 'USD',
      }),
    );
    expect(play.acknowledgeSubscription).toHaveBeenCalledWith({
      purchaseToken: 'token-1',
      productId: 'com.beatset.app.premium.month',
    });
  });

  it('refuses a token already linked to another user', async () => {
    const play: GooglePlayClient = {
      getSubscription: vi.fn().mockResolvedValue(activePurchase()),
      acknowledgeSubscription: vi.fn(),
      verifyPushAuth: vi.fn(),
    };
    const prisma = {
      membershipProduct: {
        findUnique: vi.fn().mockResolvedValue(product),
      },
      subscription: {
        findUnique: vi.fn().mockResolvedValue({ userId: 'other' }),
      },
    };
    const service = new GooglePurchaseService(
      prisma as never,
      play,
      {} as SubscriptionLifecycleService,
      {} as EntitlementService,
    );

    await expect(service.syncForUser('u1', 'token-1')).resolves.toEqual({
      success: false,
      error: {
        code: 'subscription_linked_to_other_user',
        message:
          'This Google Play subscription is already linked to another Beatset account',
      },
    });
  });

  it('replays an existing token as a renewal', async () => {
    const play: GooglePlayClient = {
      getSubscription: vi.fn().mockResolvedValue(
        activePurchase({
          acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
        }),
      ),
      acknowledgeSubscription: vi.fn(),
      verifyPushAuth: vi.fn(),
    };
    const prisma = {
      membershipProduct: {
        findUnique: vi.fn().mockResolvedValue(product),
      },
      subscription: {
        findUnique: vi.fn().mockResolvedValue({ userId: 'u1' }),
      },
    };
    const lifecycle = {
      applyPurchase: vi.fn(),
      applyRenewal: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'sub-1' },
      }),
    };
    const entitlements = {
      findCurrentSubscription: vi.fn().mockResolvedValue({
        currentPeriodEndsAt: new Date('2099-01-01T00:00:00.000Z'),
      }),
      hasActivePremium: vi.fn().mockResolvedValue(true),
    };

    const service = new GooglePurchaseService(
      prisma as never,
      play,
      lifecycle as unknown as SubscriptionLifecycleService,
      entitlements as unknown as EntitlementService,
    );

    const result = await service.syncForUser('u1', 'token-1');

    expect(result.success).toBe(true);
    expect(lifecycle.applyRenewal).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        providerSubscriptionId: 'token-1',
      }),
    );
    expect(lifecycle.applyPurchase).not.toHaveBeenCalled();
    expect(play.acknowledgeSubscription).not.toHaveBeenCalled();
  });
});
