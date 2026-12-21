import { requireOptionalNativeModule } from 'expo-modules-core';

export const GOOGLE_MONTHLY_PRODUCT_ID = 'com.beatset.app.premium.month';

export function resolveGoogleProductId(options: {
  planGoogleProductId: string | null;
  offerGoogleProductId: string | null;
  interval: 'month' | 'year';
}): string | null {
  return (
    options.planGoogleProductId ??
    options.offerGoogleProductId ??
    (options.interval === 'month' ? GOOGLE_MONTHLY_PRODUCT_ID : null)
  );
}

export function isGoogleIapPlatform(os: string): boolean {
  return os === 'android';
}

/** Store setup problems: developers see the fix, members see plain words. */
const MEMBERSHIP_UNAVAILABLE_MESSAGE = 'Membership isn’t available yet. Try again soon.';

export const GOOGLE_IAP_REBUILD_MESSAGE = __DEV__
  ? 'This Android install cannot take Google Play payments yet. Rebuild the app and open it again.'
  : 'Payments aren’t available in this version of Beatset. Update the app and try again.';

export const GOOGLE_PRODUCT_MISSING_MESSAGE = __DEV__
  ? 'This Google Play membership is not on the store yet. Add the product in Play Console, then try again.'
  : MEMBERSHIP_UNAVAILABLE_MESSAGE;

export const GOOGLE_OFFER_MISSING_MESSAGE = __DEV__
  ? 'This Google Play membership has no active offer yet. Activate the base plan in Play Console, then try again.'
  : MEMBERSHIP_UNAVAILABLE_MESSAGE;

export function isGoogleIapNativeAvailable(): boolean {
  return requireOptionalNativeModule('ExpoIap') != null;
}

export function purchaseTokenFromPurchase(purchase: {
  purchaseToken?: string | null;
}): string | null {
  const token = purchase.purchaseToken?.trim();
  return token ? token : null;
}

export function firstGoogleOfferToken(
  products: Array<{
    id: string;
    subscriptionOfferDetailsAndroid?: Array<{ offerToken?: string | null }> | null;
  }> | null,
  productId: string,
): string | null {
  const product = products?.find((candidate) => candidate.id === productId);
  const offers = product?.subscriptionOfferDetailsAndroid ?? [];
  for (const offer of offers) {
    const token = offer.offerToken?.trim();
    if (token) {
      return token;
    }
  }

  return null;
}
