import { describe, expect, it } from 'vitest';
import {
  amountMinorFromGoogleMicros,
  membershipCurrencyFromGoogle,
  snapshotGooglePrice,
} from './google-price.js';

describe('google-price', () => {
  it('converts Play micros into integer minor units', () => {
    expect(amountMinorFromGoogleMicros('3990000', 399)).toBe(399);
    expect(amountMinorFromGoogleMicros(1_200_000_000, 120_000)).toBe(120_000);
  });

  it('falls back to the catalog amount when micros are missing', () => {
    expect(amountMinorFromGoogleMicros(undefined, 399)).toBe(399);
    expect(amountMinorFromGoogleMicros('0', 399)).toBe(399);
  });

  it('only accepts NGN and USD from Play', () => {
    expect(membershipCurrencyFromGoogle('USD')).toBe('USD');
    expect(membershipCurrencyFromGoogle('NGN')).toBe('NGN');
    expect(membershipCurrencyFromGoogle('EUR')).toBeNull();
  });

  it('snapshots against the catalog when Play currency is unsupported', () => {
    expect(
      snapshotGooglePrice(
        { currency: 'EUR', priceMicros: '3500000' },
        [
          { marketKey: '*', currency: 'USD', amountMinor: 399 },
          { marketKey: 'NG', currency: 'NGN', amountMinor: 120_000 },
        ],
        null,
      ),
    ).toEqual({ currency: 'USD', amountMinor: 399 });
  });
});

