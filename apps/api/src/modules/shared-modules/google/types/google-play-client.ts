export type GoogleSubscriptionState =
  | 'SUBSCRIPTION_STATE_UNSPECIFIED'
  | 'SUBSCRIPTION_STATE_PENDING'
  | 'SUBSCRIPTION_STATE_ACTIVE'
  | 'SUBSCRIPTION_STATE_PAUSED'
  | 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'
  | 'SUBSCRIPTION_STATE_ON_HOLD'
  | 'SUBSCRIPTION_STATE_CANCELED'
  | 'SUBSCRIPTION_STATE_EXPIRED'
  | 'SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED';

export type GoogleAcknowledgementState =
  | 'ACKNOWLEDGEMENT_STATE_UNSPECIFIED'
  | 'ACKNOWLEDGEMENT_STATE_PENDING'
  | 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';

export type GoogleSubscriptionLineItem = {
  productId?: string;
  expiryTime?: string;
  autoRenewingPlan?: {
    autoRenewEnabled?: boolean;
    recurringPrice?: {
      currencyCode?: string;
      units?: string;
      nanos?: number;
    };
  };
  offerDetails?: {
    basePlanId?: string;
    offerId?: string;
  };
};

export type GoogleSubscriptionPurchaseV2 = {
  kind?: string;
  startTime?: string;
  regionCode?: string;
  subscriptionState?: GoogleSubscriptionState | string;
  latestOrderId?: string;
  acknowledgementState?: GoogleAcknowledgementState | string;
  lineItems?: GoogleSubscriptionLineItem[];
  canceledStateContext?: unknown;
};

export type GooglePlayClient = {
  getSubscription(purchaseToken: string): Promise<GoogleSubscriptionPurchaseV2>;
  acknowledgeSubscription(options: {
    purchaseToken: string;
    productId: string;
  }): Promise<void>;
  verifyPushAuth(authorizationHeader: string | undefined): Promise<boolean>;
};
