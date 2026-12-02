export type GooglePurchaseErrorCode =
  | 'google_disabled'
  | 'invalid_purchase'
  | 'product_not_configured'
  | 'duplicate_subscription'
  | 'subscription_linked_to_other_user'
  | 'purchase_not_active';

export type GooglePurchaseError = {
  code: GooglePurchaseErrorCode;
  message: string;
};

export const GOOGLE_PURCHASE_ERROR_MESSAGE: Record<
  GooglePurchaseErrorCode,
  string
> = {
  google_disabled: 'Google Play membership is not available yet',
  invalid_purchase: 'We could not confirm this Google Play purchase',
  product_not_configured: 'This Google Play product is not available yet',
  duplicate_subscription: 'You already have an active membership',
  subscription_linked_to_other_user:
    'This Google Play subscription is already linked to another Beatset account',
  purchase_not_active: 'This Google Play subscription is no longer active',
};
