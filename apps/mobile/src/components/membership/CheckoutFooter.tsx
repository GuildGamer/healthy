import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { DeckButton } from '@/components/deck';
import { InlineNotice } from '@/components/forms';
import { APPLE_IAP_REBUILD_MESSAGE, isAppleIapNativeAvailable } from '@/lib/apple-membership';
import { GOOGLE_IAP_REBUILD_MESSAGE, isGoogleIapNativeAvailable } from '@/lib/google-membership';
import { useAppleMembership } from '@/lib/use-apple-membership';
import { useGoogleMembership } from '@/lib/use-google-membership';

export function AppleCheckoutFooter({
  ctaLabel,
  productId,
}: {
  ctaLabel: string;
  productId: string | null;
}) {
  if (isAppleIapNativeAvailable()) {
    return <AppleStoreCheckoutFooter ctaLabel={ctaLabel} productId={productId} />;
  }

  return (
    <UnavailableStoreCheckoutFooter
      ctaLabel={ctaLabel}
      rebuildMessage={APPLE_IAP_REBUILD_MESSAGE}
    />
  );
}

export function GoogleCheckoutFooter({
  ctaLabel,
  productId,
}: {
  ctaLabel: string;
  productId: string | null;
}) {
  if (isGoogleIapNativeAvailable()) {
    return <GoogleStoreCheckoutFooter ctaLabel={ctaLabel} productId={productId} />;
  }

  return (
    <UnavailableStoreCheckoutFooter
      ctaLabel={ctaLabel}
      rebuildMessage={GOOGLE_IAP_REBUILD_MESSAGE}
    />
  );
}

function UnavailableStoreCheckoutFooter({
  ctaLabel,
  rebuildMessage,
}: {
  ctaLabel: string;
  rebuildMessage: string;
}) {
  const [message, setMessage] = useState<string | null>(null);

  return (
    <>
      <HeldByNotice message={message}>
        <DeckButton
          label={ctaLabel}
          onPress={() => setMessage(rebuildMessage)}
          testID="pricing-pay"
        />
      </HeldByNotice>
      <DeckButton
        label="Restore purchases"
        onPress={() => setMessage(rebuildMessage)}
        testID="pricing-restore"
        variant="quiet"
      />
    </>
  );
}

function AppleStoreCheckoutFooter({
  ctaLabel,
  productId,
}: {
  ctaLabel: string;
  productId: string | null;
}) {
  const queryClient = useQueryClient();
  const { busy, error, restore, subscribe } = useAppleMembership({
    onSynced: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['membership-offer'] }),
        queryClient.invalidateQueries({ queryKey: ['me'] }),
      ]);
    },
  });

  return (
    <>
      <HeldByNotice message={error}>
        <DeckButton
          label={ctaLabel}
          loading={busy}
          onPress={() => {
            void subscribe(productId ?? '');
          }}
          testID="pricing-pay"
        />
      </HeldByNotice>
      <DeckButton
        disabled={busy}
        label="Restore purchases"
        onPress={() => {
          void restore();
        }}
        testID="pricing-restore"
        variant="quiet"
      />
    </>
  );
}

function GoogleStoreCheckoutFooter({
  ctaLabel,
  productId,
}: {
  ctaLabel: string;
  productId: string | null;
}) {
  const queryClient = useQueryClient();
  const { busy, error, restore, subscribe } = useGoogleMembership({
    onSynced: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['membership-offer'] }),
        queryClient.invalidateQueries({ queryKey: ['me'] }),
      ]);
    },
  });

  return (
    <>
      <HeldByNotice message={error}>
        <DeckButton
          label={ctaLabel}
          loading={busy}
          onPress={() => {
            void subscribe(productId ?? '');
          }}
          testID="pricing-pay"
        />
      </HeldByNotice>
      <DeckButton
        disabled={busy}
        label="Restore purchases"
        onPress={() => {
          void restore();
        }}
        testID="pricing-restore"
        variant="quiet"
      />
    </>
  );
}

/** When paying failed, the notice holds the pay button: the problem and the fix are one shape. */
function HeldByNotice({ message, children }: { message?: string | null; children: ReactNode }) {
  if (!message) {
    return <>{children}</>;
  }
  return (
    <InlineNotice message={message} placement="action" tone="error">
      {children}
    </InlineNotice>
  );
}
