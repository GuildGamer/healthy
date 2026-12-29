import { InlineNotice } from '@/components/forms';
import { AthleteWelcome, useHasAthlete } from './AthleteWelcome';
import { FrontDoorLayout, FrontDoorTitle } from './FrontDoorLayout';
import { SwitchLink } from './FrontDoorText';
import { AppleAuthButton, EmailAuthButton, GoogleAuthButton } from './SocialAuthButton';
import { useAppleSignIn } from './use-apple-sign-in';
import { useGoogleSignIn } from './use-google-sign-in';
import { useLastSignInMethod } from './use-last-sign-in-method';
import { WelcomeDeck } from './WelcomeDeck';

interface WelcomeBackScreenProps {
  onBackPress: () => void;
  onEmailPress: () => void;
  onNewHerePress: () => void;
  onSignedIn: () => Promise<void> | void;
}

/** The same ways in as sign-up, with the one this phone used last marked. */
export function WelcomeBackScreen({
  onBackPress,
  onEmailPress,
  onNewHerePress,
  onSignedIn,
}: WelcomeBackScreenProps) {
  const apple = useAppleSignIn(onSignedIn);
  const google = useGoogleSignIn(onSignedIn);
  const athlete = useHasAthlete();
  const lastSignInMethod = useLastSignInMethod();
  const socialBusy = apple.isPending || google.isPending;
  const socialError = apple.errorMessage ?? google.errorMessage;

  return (
    <FrontDoorLayout
      dock={
        <>
          {apple.isAvailable ? (
            <AppleAuthButton
              disabled={google.isPending}
              isLastUsed={lastSignInMethod === 'apple'}
              loading={apple.isPending}
              onPress={() => void apple.start()}
              testID="login-apple"
            />
          ) : null}
          <GoogleAuthButton
            disabled={apple.isPending}
            isLastUsed={lastSignInMethod === 'google'}
            loading={google.isPending}
            onPress={() => void google.start()}
            testID="login-google"
          />
          <EmailAuthButton
            disabled={socialBusy}
            isLastUsed={lastSignInMethod === 'email'}
            onPress={onEmailPress}
            testID="login-with-email"
          />
          <SwitchLink
            action="Make an account"
            lead="New here?"
            onPress={onNewHerePress}
            testID="login-sign-up"
          />
        </>
      }
      onBackPress={onBackPress}
      testID="welcome-back"
    >
      {athlete.hasAthlete ? (
        <AthleteWelcome
          errorMessage={socialError}
          isSigningIn={socialBusy}
          isUnderBackButton
          onUnavailable={athlete.giveUp}
        />
      ) : (
        <>
          <FrontDoorTitle
            subtitle="Log in the way you signed up. Your streak, points and groups are kept with your account."
            title="Welcome back"
          />
          <WelcomeDeck />
          {socialError ? <InlineNotice icon="alert" message={socialError} tone="error" /> : null}
        </>
      )}
    </FrontDoorLayout>
  );
}
