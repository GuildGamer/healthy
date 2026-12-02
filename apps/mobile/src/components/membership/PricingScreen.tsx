import type { MembershipOffer } from '@product/contract';
import { formatMembershipAmount } from '@product/contract';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { DeckButton } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { InlineNotice } from '@/components/forms';
import { SettingsGroup, SettingsLinkRow, SettingsNote } from '@/components/settings';
import { trackEvent } from '@/lib/analytics';
import { apiClient } from '@/lib/api';
import { resolveAppleProductId } from '@/lib/apple-membership';
import { resolveGoogleProductId } from '@/lib/google-membership';
import { AppleCheckoutFooter, GoogleCheckoutFooter } from './CheckoutFooter';
import {
  MEMBERSHIP_INTERVAL_UNIT,
  manageSubscriptionLink,
  memberEyebrow,
  punctuateMembershipCopy,
} from './membership-copy';
import { MembershipHero } from './MembershipHero';
import { PlanChoice } from './PlanChoice';
import { PricingShell } from './PricingShell';

type PricingSource = 'success' | 'profile' | 'other';

type PricingScreenProps = {
  onClose: () => void;
  /** Soft entry after a win — slightly warmer copy. */
  source?: PricingSource;
};

const DEFAULT_HEADLINE = 'Every challenge, and a nudge to finish.';
const WIN_HEADLINE = 'Keep that win going.';

export function PricingScreen({ onClose, source = 'other' }: PricingScreenProps) {
  const offerQuery = useQuery({
    queryKey: ['membership-offer'],
    queryFn: () => apiClient.getMembershipOffer(),
  });
  const offer = offerQuery.data;

  if (offerQuery.isPending) {
    return (
      <PricingShell closeLabel="Close" onClose={onClose}>
        <Loader />
      </PricingShell>
    );
  }

  if (offerQuery.isError || !offer || offer.plans.length === 0) {
    return (
      <PricingShell
        closeLabel="Close"
        dock={<DeckButton label="Close" onPress={onClose} testID="pricing-done" variant="quiet" />}
        onClose={onClose}
      >
        <InlineNotice
          icon="offline"
          message="Membership is not available yet. Try again soon."
          tone="error"
        />
      </PricingShell>
    );
  }

  if (offer.hasMembership) {
    return <MemberView offer={offer} onClose={onClose} />;
  }

  return <OfferView offer={offer} onClose={onClose} source={source} />;
}

/** No selling: when it renews, what is included, and where to manage it. */
function MemberView({ offer, onClose }: { offer: MembershipOffer; onClose: () => void }) {
  const manageLink = manageSubscriptionLink(offer.currentSubscription);

  return (
    <PricingShell closeLabel="Close" onClose={onClose} testID="pricing-screen-active">
      <MembershipHero
        eyebrow={memberEyebrow(offer.currentSubscription)}
        perks={offer.features.map(punctuateMembershipCopy)}
        title="You’re a member."
      />
      {manageLink ? (
        <SettingsGroup>
          <SettingsLinkRow
            isExternal
            label={manageLink.label}
            onPress={() => void Linking.openURL(manageLink.url).catch(() => undefined)}
            testID="pricing-manage"
          />
        </SettingsGroup>
      ) : null}
    </PricingShell>
  );
}

function OfferView({
  offer,
  onClose,
  source,
}: {
  offer: MembershipOffer;
  onClose: () => void;
  source: PricingSource;
}) {
  const [selectedPlanId, setSelectedPlanId] = useState(offer.planId);
  const isAppleCheckout = Platform.OS === 'ios';
  const isGoogleCheckout = Platform.OS === 'android';
  const plan =
    offer.plans.find((candidate) => candidate.planId === selectedPlanId) ?? offer.plans[0];

  useEffect(() => {
    trackEvent('paywall_viewed', { source });
  }, [source]);

  if (!plan) {
    return null;
  }

  const amountLabel = formatMembershipAmount(plan.currency, plan.amountMinor);
  const intervalUnit = MEMBERSHIP_INTERVAL_UNIT[plan.interval];
  const ctaLabel =
    plan.ctaLabel?.trim() || `Subscribe for ${amountLabel} ${intervalUnit}`;
  const fallbackHeadline = source === 'success' ? WIN_HEADLINE : DEFAULT_HEADLINE;
  const showPlanChoice =
    (isAppleCheckout || isGoogleCheckout) && offer.plans.length > 1;

  return (
    <PricingShell
      closeLabel="Not now"
      dock={
        isAppleCheckout ? (
          <AppleCheckoutFooter
            ctaLabel={ctaLabel}
            productId={resolveAppleProductId({
              planAppleProductId: plan.appleProductId,
              offerAppleProductId: offer.appleProductId,
              interval: plan.interval,
            })}
          />
        ) : isGoogleCheckout ? (
          <GoogleCheckoutFooter
            ctaLabel={ctaLabel}
            productId={resolveGoogleProductId({
              planGoogleProductId: plan.googleProductId,
              offerGoogleProductId: offer.googleProductId,
              interval: plan.interval,
            })}
          />
        ) : null
      }
      onClose={onClose}
      testID="pricing-screen"
    >
      <MembershipHero
        eyebrow="Membership"
        perks={plan.features.map(punctuateMembershipCopy)}
        title={punctuateMembershipCopy(plan.headline?.trim() || fallbackHeadline)}
      />
      {showPlanChoice ? (
        <PlanChoice
          onSelect={(planId) => {
            setSelectedPlanId(planId);
            const selected = offer.plans.find((candidate) => candidate.planId === planId);
            if (selected) {
              trackEvent('plan_selected', { planSlug: selected.slug });
            }
          }}
          plans={offer.plans}
          selectedPlanId={plan.planId}
        />
      ) : null}
      <SettingsNote centered>
        {isAppleCheckout
          ? 'Cancel any time in the App Store. Walks stay free. Two free camera-counted sets, then membership.'
          : 'Cancel any time in Google Play. Walks stay free. Two free camera-counted sets, then membership.'}
      </SettingsNote>
    </PricingShell>
  );
}
