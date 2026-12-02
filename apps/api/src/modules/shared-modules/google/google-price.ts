import type { CountryCode, MembershipCurrency } from '@product/contract';
import { pickPlanPrice } from '../../../shared/membership/membership-pricing.js';

type CatalogPrice = {
  marketKey: string;
  currency: MembershipCurrency;
  amountMinor: number;
};

/** Play prices are micros of the currency (1/1_000_000). Catalog uses minor units. */
export function amountMinorFromGoogleMicros(
  priceMicros: string | number | undefined,
  catalogAmountMinor: number,
): number {
  if (priceMicros === undefined || priceMicros === null) {
    return catalogAmountMinor;
  }

  const micros =
    typeof priceMicros === 'number' ? priceMicros : Number(priceMicros);
  if (!Number.isFinite(micros) || micros <= 0) {
    return catalogAmountMinor;
  }

  return Math.round(micros / 10_000);
}

export function membershipCurrencyFromGoogle(
  currency: string | undefined,
): MembershipCurrency | null {
  if (currency === 'NGN' || currency === 'USD') {
    return currency;
  }

  return null;
}

export function snapshotGooglePrice(
  purchase: {
    currency?: string;
    priceMicros?: string | number;
  },
  catalogPrices: CatalogPrice[],
  countryCode: CountryCode | null,
): { currency: MembershipCurrency; amountMinor: number } {
  const catalog = pickPlanPrice(catalogPrices, countryCode);
  const currency = membershipCurrencyFromGoogle(purchase.currency);
  if (!currency) {
    return {
      currency: catalog.currency,
      amountMinor: catalog.amountMinor,
    };
  }

  return {
    currency,
    amountMinor: amountMinorFromGoogleMicros(
      purchase.priceMicros,
      catalog.amountMinor,
    ),
  };
}
