/**
 * Google Play Real-time developer notification subscriptionNotification.notificationType.
 * @see https://developer.android.com/google/play/billing/rtdn-reference
 */
export const GOOGLE_SUBSCRIPTION_NOTIFICATION = {
  RECOVERED: 1,
  RENEWED: 2,
  CANCELED: 3,
  PURCHASED: 4,
  ON_HOLD: 5,
  IN_GRACE_PERIOD: 6,
  RESTARTED: 7,
  PRICE_CHANGE_CONFIRMED: 8,
  DEFERRED: 9,
  PAUSED: 10,
  PAUSE_SCHEDULE_CHANGED: 11,
  REVOKED: 12,
  EXPIRED: 13,
  PENDING_PURCHASE_CANCELED: 20,
} as const;

export type GoogleNotificationAction =
  | { kind: 'renew' }
  | { kind: 'cancel' }
  | { kind: 'expire' }
  | { kind: 'revoke' }
  | { kind: 'renewal_failure'; inGrace: boolean }
  | { kind: 'ignore' };

export function googleNotificationAction(
  notificationType: number | undefined,
): GoogleNotificationAction {
  if (
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.RECOVERED ||
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.RENEWED ||
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.PURCHASED ||
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.RESTARTED
  ) {
    return { kind: 'renew' };
  }

  if (notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.CANCELED) {
    return { kind: 'cancel' };
  }

  if (notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.IN_GRACE_PERIOD) {
    return { kind: 'renewal_failure', inGrace: true };
  }

  if (
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.ON_HOLD ||
    notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.PAUSED
  ) {
    return { kind: 'renewal_failure', inGrace: false };
  }

  if (notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.EXPIRED) {
    return { kind: 'expire' };
  }

  if (notificationType === GOOGLE_SUBSCRIPTION_NOTIFICATION.REVOKED) {
    return { kind: 'revoke' };
  }

  return { kind: 'ignore' };
}
