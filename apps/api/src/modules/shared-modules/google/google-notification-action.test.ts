import { describe, expect, it } from 'vitest';
import {
  GOOGLE_SUBSCRIPTION_NOTIFICATION,
  googleNotificationAction,
} from './google-notification-action.js';

describe('googleNotificationAction', () => {
  it('maps renewals and purchases to renew', () => {
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.PURCHASED),
    ).toEqual({ kind: 'renew' });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.RENEWED),
    ).toEqual({ kind: 'renew' });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.RECOVERED),
    ).toEqual({ kind: 'renew' });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.RESTARTED),
    ).toEqual({ kind: 'renew' });
  });

  it('maps cancel, expire, and revoke', () => {
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.CANCELED),
    ).toEqual({ kind: 'cancel' });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.EXPIRED),
    ).toEqual({ kind: 'expire' });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.REVOKED),
    ).toEqual({ kind: 'revoke' });
  });

  it('maps grace and hold failures', () => {
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.IN_GRACE_PERIOD),
    ).toEqual({ kind: 'renewal_failure', inGrace: true });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.ON_HOLD),
    ).toEqual({ kind: 'renewal_failure', inGrace: false });
    expect(
      googleNotificationAction(GOOGLE_SUBSCRIPTION_NOTIFICATION.PAUSED),
    ).toEqual({ kind: 'renewal_failure', inGrace: false });
  });

  it('ignores unknown notification types', () => {
    expect(googleNotificationAction(99)).toEqual({ kind: 'ignore' });
    expect(googleNotificationAction(undefined)).toEqual({ kind: 'ignore' });
  });
});
