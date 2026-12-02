import {
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  useIAP,
  type Purchase,
} from 'expo-iap';
import { useCallback, useRef, useState } from 'react';
import { apiClient } from '@/lib/api';
import {
  isUserCancelledPurchase,
  latestRestorablePurchase,
  messageFromPurchaseError,
  storeListsProduct,
} from '@/lib/apple-membership';
import {
  GOOGLE_OFFER_MISSING_MESSAGE,
  GOOGLE_PRODUCT_MISSING_MESSAGE,
  firstGoogleOfferToken,
  purchaseTokenFromPurchase,
} from '@/lib/google-membership';

type UseGoogleMembershipOptions = {
  onSynced: () => Promise<void>;
};

export function useGoogleMembership({ onSynced }: UseGoogleMembershipOptions) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSyncedRef = useRef(onSynced);
  onSyncedRef.current = onSynced;

  const syncPurchase = useCallback(async (purchase: Purchase) => {
    const purchaseToken = purchaseTokenFromPurchase(purchase);
    if (!purchaseToken) {
      setError('We could not confirm this Google Play purchase');
      return;
    }

    try {
      await apiClient.syncGooglePurchase({ purchaseToken });
      await finishTransaction({ purchase, isConsumable: false });
      await onSyncedRef.current();
      setError(null);
    } catch (caught) {
      setError(
        messageFromPurchaseError(
          caught,
          'We could not confirm this Google Play purchase. Try Restore purchases.',
        ),
      );
    }
  }, []);

  const { connected, requestPurchase } = useIAP({
    onPurchaseSuccess: (purchase) => {
      void (async () => {
        setBusy(true);
        try {
          await syncPurchase(purchase);
        } finally {
          setBusy(false);
        }
      })();
    },
    onPurchaseError: (purchaseError) => {
      setBusy(false);
      if (isUserCancelledPurchase(purchaseError)) {
        return;
      }

      setError(
        messageFromPurchaseError(
          purchaseError,
          'We could not complete this Google Play purchase. Try Restore purchases.',
        ),
      );
    },
  });

  const subscribe = useCallback(
    async (productId: string) => {
      if (!productId) {
        setError('Google Play membership is not available yet');
        return;
      }

      if (!connected) {
        setError('Google Play payments are still connecting. Try again in a moment.');
        return;
      }

      setBusy(true);
      setError(null);
      try {
        const listed = await fetchProducts({
          skus: [productId],
          type: 'subs',
        });
        if (!storeListsProduct(listed, productId)) {
          setError(GOOGLE_PRODUCT_MISSING_MESSAGE);
          return;
        }

        const offerToken = firstGoogleOfferToken(listed, productId);
        if (!offerToken) {
          setError(GOOGLE_OFFER_MISSING_MESSAGE);
          return;
        }

        await requestPurchase({
          request: {
            google: {
              skus: [productId],
              subscriptionOffers: [{ sku: productId, offerToken }],
            },
          },
          type: 'subs',
        });
      } catch (caught) {
        if (isUserCancelledPurchase(caught)) {
          return;
        }

        setError(
          messageFromPurchaseError(
            caught,
            'We could not start this Google Play purchase. Try Restore purchases.',
          ),
        );
      } finally {
        setBusy(false);
      }
    },
    [connected, requestPurchase],
  );

  const restore = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const purchases = await getAvailablePurchases();
      const latest = latestRestorablePurchase(purchases);
      if (!latest) {
        setError('No Google Play subscription to restore on this device');
        return;
      }

      await syncPurchase(latest);
    } catch (caught) {
      setError(
        messageFromPurchaseError(caught, 'We could not restore this Google Play purchase'),
      );
    } finally {
      setBusy(false);
    }
  }, [syncPurchase]);

  return { busy, error, restore, subscribe };
}
