import { spacing } from '@product/brand';
import { useIsFocused } from '@react-navigation/native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { lazy, Suspense } from 'react';
import { StyleSheet, View } from 'react-native';
import { InlineNotice } from '@/components/forms';
import { BeatsetWordmark } from '@/components/icons';
import { useIsAppRevealed } from '@/lib/launch-reveal';
import { useTheme } from '@/theme';

const WORDMARK_HEIGHT = 26;
const WORDMARK_TOP = 19;
const WORDMARK_BOTTOM = WORDMARK_TOP + WORDMARK_HEIGHT;
/** Below this the athlete is too small to read, so the page scrolls instead. */
const SHORTEST_STAGE = 280;

/**
 * Loaded on this screen only: people who are signed in never pay for it, and
 * a build without the graphics module never touches it.
 */
const AthleteStage = lazy(
  async () => require('./athlete/AthleteStage') as typeof import('./athlete/AthleteStage'),
);

/** False on an installed build from before the graphics module was added. */
export function canShowAthlete(): boolean {
  return requireOptionalNativeModule('ExponentGLObjectManager') !== null;
}

interface AthleteWelcomeProps {
  /** A sign-in is under way: he leaves, and comes back if it does not go through. */
  isSigningIn: boolean;
  errorMessage: string | null;
  onUnavailable: () => void;
}

/** The first screen's whole welcome: the wordmark, and the athlete under it. */
export function AthleteWelcome({ isSigningIn, errorMessage, onUnavailable }: AthleteWelcomeProps) {
  const { colors } = useTheme();
  const isFocused = useIsFocused();
  const isAppRevealed = useIsAppRevealed();

  return (
    <View style={styles.welcome}>
      <Suspense fallback={null}>
        <AthleteStage
          headroom={WORDMARK_BOTTOM}
          isPresent={isAppRevealed && isFocused && !isSigningIn}
          onUnavailable={onUnavailable}
        />
      </Suspense>
      <BeatsetWordmark color={colors.text} height={WORDMARK_HEIGHT} />
      {errorMessage ? (
        <View style={styles.notice}>
          <InlineNotice icon="alert" message={errorMessage} tone="error" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Edge to edge, and down to the buttons: undoes the page padding around it. */
  welcome: {
    flex: 1,
    minHeight: SHORTEST_STAGE,
    marginTop: -spacing.sm,
    marginHorizontal: -spacing.lg,
    marginBottom: -spacing.lg,
    paddingTop: WORDMARK_TOP,
    alignItems: 'center',
  },
  /** Over the floor rather than under it, so the stage keeps its size. */
  notice: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.sm,
  },
});
