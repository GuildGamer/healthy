import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@product/db';
import { PRISMA } from '../database/prisma.tokens.js';
import { SubscriptionLifecycleService } from '../subscriptions/subscription-lifecycle.service.js';
import type { ProviderEventInput } from '../subscriptions/types/subscription-lifecycle.js';
import { googleNotificationAction } from './google-notification-action.js';
import { GOOGLE_PLAY_CLIENT } from './google.tokens.js';
import type { GooglePlayClient } from './types/google-play-client.js';

export type GoogleWebhookHandleError =
  | 'google_disabled'
  | 'unauthorized'
  | 'invalid_payload';

export type GoogleWebhookHandleResult =
  | { success: true }
  | { success: false; error: GoogleWebhookHandleError };

type DeveloperNotification = {
  version?: string;
  packageName?: string;
  eventTimeMillis?: string;
  subscriptionNotification?: {
    version?: string;
    notificationType?: number;
    purchaseToken?: string;
    subscriptionId?: string;
  };
  voidedPurchaseNotification?: {
    purchaseToken?: string;
    orderId?: string;
    productType?: number;
    refundType?: number;
  };
  testNotification?: {
    version?: string;
  };
};

@Injectable()
export class GoogleWebhookService {
  private readonly logger = new Logger(GoogleWebhookService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(GOOGLE_PLAY_CLIENT)
    private readonly play: GooglePlayClient | null,
    private readonly lifecycle: SubscriptionLifecycleService,
  ) {}

  async handlePush(
    authorizationHeader: string | undefined,
    body: unknown,
  ): Promise<GoogleWebhookHandleResult> {
    if (!this.play) {
      return { success: false, error: 'google_disabled' };
    }

    const authorized = await this.play.verifyPushAuth(authorizationHeader);
    if (!authorized) {
      return { success: false, error: 'unauthorized' };
    }

    const message = readPubSubMessage(body);
    if (!message) {
      return { success: false, error: 'invalid_payload' };
    }

    let notification: DeveloperNotification;
    try {
      const decoded = Buffer.from(message.data, 'base64').toString('utf8');
      notification = JSON.parse(decoded) as DeveloperNotification;
    } catch {
      return { success: false, error: 'invalid_payload' };
    }

    const event = providerEvent(message.messageId, notificationTypeOf(notification), {
      messageId: message.messageId,
      notification,
    });

    if (notification.testNotification) {
      await this.rememberIgnored(event);
      return { success: true };
    }

    if (notification.voidedPurchaseNotification?.purchaseToken) {
      await this.lifecycle.applyRevocation({
        provider: 'google',
        providerSubscriptionId:
          notification.voidedPurchaseNotification.purchaseToken,
        event,
      });
      return { success: true };
    }

    const subscriptionNotification = notification.subscriptionNotification;
    const purchaseToken = subscriptionNotification?.purchaseToken?.trim() ?? null;
    const notificationType = subscriptionNotification?.notificationType;
    if (!purchaseToken || notificationType === undefined) {
      await this.rememberIgnored(event);
      return { success: true };
    }

    const action = googleNotificationAction(notificationType);
    if (action.kind === 'ignore') {
      await this.rememberIgnored(event);
      return { success: true };
    }

    let expiresAt: Date | null = null;
    let graceEndsAt: Date | null = null;

    try {
      const purchase = await this.play.getSubscription(purchaseToken);
      const lineItem = purchase.lineItems?.[0];
      expiresAt = lineItem?.expiryTime ? new Date(lineItem.expiryTime) : null;
      if (
        purchase.subscriptionState === 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' &&
        expiresAt
      ) {
        graceEndsAt = expiresAt;
      }
    } catch {
      this.logger.warn(
        `Google RTDN ${message.messageId}: could not refresh purchase token`,
      );
      if (action.kind === 'renew') {
        return { success: false, error: 'invalid_payload' };
      }
    }

    await this.applyAction(action, purchaseToken, event, expiresAt, graceEndsAt);
    return { success: true };
  }

  private async applyAction(
    action: Exclude<
      ReturnType<typeof googleNotificationAction>,
      { kind: 'ignore' }
    >,
    purchaseToken: string,
    event: ProviderEventInput,
    expiresAt: Date | null,
    graceEndsAt: Date | null,
  ): Promise<void> {
    if (action.kind === 'renew') {
      await this.lifecycle.applyRenewal({
        provider: 'google',
        providerSubscriptionId: purchaseToken,
        paidThroughAt: expiresAt ?? undefined,
        event,
      });
      return;
    }

    if (action.kind === 'cancel') {
      await this.lifecycle.applyCancellation({
        provider: 'google',
        providerSubscriptionId: purchaseToken,
        event,
      });
      return;
    }

    if (action.kind === 'expire') {
      await this.lifecycle.applyExpiration({
        provider: 'google',
        providerSubscriptionId: purchaseToken,
        event,
      });
      return;
    }

    if (action.kind === 'revoke') {
      await this.lifecycle.applyRevocation({
        provider: 'google',
        providerSubscriptionId: purchaseToken,
        event,
      });
      return;
    }

    await this.lifecycle.applyRenewalFailure({
      provider: 'google',
      providerSubscriptionId: purchaseToken,
      graceEndsAt: action.inGrace ? (graceEndsAt ?? undefined) : undefined,
      event,
    });
  }

  private async rememberIgnored(event: ProviderEventInput): Promise<void> {
    try {
      await this.prisma.subscriptionProviderEvent.create({
        data: {
          provider: event.provider,
          providerEventId: event.providerEventId,
          eventType: event.eventType,
          payload: event.payload,
          processingStatus: 'ignored',
          processedAt: new Date(),
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return;
      }

      throw error;
    }
  }
}

function readPubSubMessage(
  body: unknown,
): { messageId: string; data: string } | null {
  if (typeof body !== 'object' || body === null || !('message' in body)) {
    return null;
  }

  const message = body.message;
  if (typeof message !== 'object' || message === null) {
    return null;
  }

  if (!('data' in message) || !('messageId' in message)) {
    return null;
  }

  const data = message.data;
  const messageId = message.messageId;
  if (typeof data !== 'string' || typeof messageId !== 'string') {
    return null;
  }

  const trimmedData = data.trim();
  const trimmedId = messageId.trim();
  if (!trimmedData || !trimmedId) {
    return null;
  }

  return { messageId: trimmedId, data: trimmedData };
}

function notificationTypeOf(notification: DeveloperNotification): string {
  if (notification.testNotification) {
    return 'test';
  }

  if (notification.voidedPurchaseNotification) {
    return 'voided_purchase';
  }

  if (notification.subscriptionNotification?.notificationType !== undefined) {
    return `subscription_${notification.subscriptionNotification.notificationType}`;
  }

  return 'unknown';
}

function providerEvent(
  messageId: string,
  eventType: string,
  payload: Prisma.InputJsonValue,
): ProviderEventInput {
  return {
    provider: 'google',
    providerEventId: messageId,
    eventType,
    payload,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}
