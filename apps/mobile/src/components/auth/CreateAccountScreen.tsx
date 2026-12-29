import type { PublicMatchInvitePreview } from '@product/contract';
import { spacing } from '@product/brand';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenLoader } from '@/components/feedback';
import { InlineNotice } from '@/components/forms';
import { AthleteWelcome, canShowAthlete } from './AthleteWelcome';
import { FIRST_SCREEN } from './constants/first-screen';
import { DeckCard } from './DeckCard';
import { FrontDoorLayout, FrontDoorTitle } from './FrontDoorLayout';
import { FieldNote, SwitchLink, TermsLine } from './FrontDoorText';
import { inviteDeckCard, inviteJoinLine, invitePrivacyNote } from './invite-copy';
import { AppleAuthButton, EmailAuthButton, GoogleAuthButton } from './SocialAuthButton';
import { useAppleSignIn } from './use-apple-sign-in';
import { useGoogleSignIn } from './use-google-sign-in';
import { usePendingInvite } from './use-pending-sign-up';
import { WelcomeDeck } from './WelcomeDeck';

interface CreateAccountScreenProps {
  onEmailPress: () => void;
  onLoginPress: () => void;
  onSignedIn: () => Promise<void> | void;
}

/**
 * The first screen: making the account comes before anything else, so it is
 * the one thing asked. Arriving from a group link, it is about the group.
 */
export function CreateAccountScreen({
  onEmailPress,
  onLoginPress,
  onSignedIn,
}: CreateAccountScreenProps) {
  const apple = useAppleSignIn(onSignedIn);
  const google = useGoogleSignIn(onSignedIn);
  const pendingInvite = usePendingInvite();
  const socialBusy = apple.isPending || google.isPending;
  const [hasAthlete, setHasAthlete] = useState(() => FIRST_SCREEN === 'athlete' && canShowAthlete());

  if (pendingInvite.isPending) {
    return <ScreenLoader />;
  }

  const invite = pendingInvite.invite;
  const socialError = apple.errorMessage ?? google.errorMessage;

  return (
    <FrontDoorLayout
      dock={
        <>
          {apple.isAvailable ? (
            <AppleAuthButton
              disabled={google.isPending}
              loading={apple.isPending}
              onPress={() => void apple.start()}
            />
          ) : null}
          <GoogleAuthButton
            disabled={apple.isPending}
            loading={google.isPending}
            onPress={() => void google.start()}
          />
          <EmailAuthButton disabled={socialBusy} onPress={onEmailPress} />
          <TermsLine />
          <SwitchLink
            action="Log in"
            lead="I have an account ·"
            onPress={onLoginPress}
            testID="onboarding-login"
          />
        </>
      }
      testID="create-account"
    >
      {!invite && hasAthlete ? (
        <AthleteWelcome
          errorMessage={socialError}
          isSigningIn={socialBusy}
          onUnavailable={() => setHasAthlete(false)}
        />
      ) : (
        <>
          {invite ? <InviteWelcome invite={invite} /> : <CardsWelcome />}
          {socialError ? <InlineNotice icon="alert" message={socialError} tone="error" /> : null}
        </>
      )}
    </FrontDoorLayout>
  );
}

function CardsWelcome() {
  return (
    <>
      <FrontDoorTitle
        subtitle="Camera-counted contests with friends. Push-ups, planks, squats. Settle who’s stronger."
        title="Welcome to Beatset"
      />
      <WelcomeDeck />
    </>
  );
}

/** One still card for the group, in place of the examples. */
function InviteWelcome({ invite }: { invite: PublicMatchInvitePreview }) {
  return (
    <>
      <FrontDoorTitle
        subtitle={inviteJoinLine(invite)}
        title={`${invite.hostDisplayName} invited you`}
      />
      <View style={styles.inviteCard} testID="invite-card">
        <DeckCard card={inviteDeckCard(invite, new Date())} />
      </View>
      <FieldNote centered>{invitePrivacyNote(invite)}</FieldNote>
    </>
  );
}

const styles = StyleSheet.create({
  inviteCard: {
    marginTop: spacing.lg,
  },
});
