import {
  firstGoogleOfferToken,
  isGoogleIapPlatform,
  purchaseTokenFromPurchase,
  resolveGoogleProductId,
} from './google-membership';

describe('google-membership helpers', () => {
  it('resolves the Google product id with plan, offer, then monthly fallback', () => {
    expect(
      resolveGoogleProductId({
        planGoogleProductId: 'plan.sku',
        offerGoogleProductId: 'offer.sku',
        interval: 'month',
      }),
    ).toBe('plan.sku');
    expect(
      resolveGoogleProductId({
        planGoogleProductId: null,
        offerGoogleProductId: 'offer.sku',
        interval: 'month',
      }),
    ).toBe('offer.sku');
    expect(
      resolveGoogleProductId({
        planGoogleProductId: null,
        offerGoogleProductId: null,
        interval: 'month',
      }),
    ).toBe('com.beatset.app.premium.month');
    expect(
      resolveGoogleProductId({
        planGoogleProductId: null,
        offerGoogleProductId: null,
        interval: 'year',
      }),
    ).toBeNull();
  });

  it('only treats Android as the Google IAP platform', () => {
    expect(isGoogleIapPlatform('android')).toBe(true);
    expect(isGoogleIapPlatform('ios')).toBe(false);
  });

  it('reads the purchase token and first offer token', () => {
    expect(purchaseTokenFromPurchase({ purchaseToken: '  token  ' })).toBe('token');
    expect(purchaseTokenFromPurchase({ purchaseToken: '   ' })).toBeNull();
    expect(
      firstGoogleOfferToken(
        [
          {
            id: 'com.beatset.app.premium.month',
            subscriptionOfferDetailsAndroid: [
              { offerToken: null },
              { offerToken: ' offer-1 ' },
            ],
          },
        ],
        'com.beatset.app.premium.month',
      ),
    ).toBe('offer-1');
  });
});
