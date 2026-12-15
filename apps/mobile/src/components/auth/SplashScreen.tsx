import { fontSize, fontWeight, spacing } from '@product/brand';
import { Animated, StyleSheet, Text } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { SPLASH_ICON_RADIUS, SPLASH_ICON_SIZE } from './constants/splash-intro';
import { SplashStrikeTile } from './SplashStrikeTile';
import { useSplashIntro } from './use-splash-intro';

/**
 * The backdrop is a frame around a tile-shaped window: its border is the page
 * colour and its inner edge is the window. Thick enough to cover any screen
 * at rest; the window sits just inside the tile so nothing leaks around it.
 */
const BACKDROP_BORDER = 1200;
const WINDOW_INSET = 1;
const BACKDROP_SIZE = SPLASH_ICON_SIZE - WINDOW_INSET * 2 + BACKDROP_BORDER * 2;

interface SplashScreenProps {
  /** True once the native splash has been told to hide; the intro clock starts here. */
  hasNativeSplashHidden: boolean;
  /** True once the screen underneath can take over: the burst follows the strike. */
  isReady: boolean;
  /** After the burst (or the Reduce Motion fade), so the overlay can be unmounted. */
  onExited: () => void;
}

/**
 * One overlay above the whole app for launch. The icon sits at dead centre,
 * where the native splash leaves it: a whole b takes the bolt, the wordmark
 * lands, and once the app is ready the tile bursts open into a window onto it.
 */
export function SplashScreen({ hasNativeSplashHidden, isReady, onExited }: SplashScreenProps) {
  const styles = useThemedStyles(createStyles);
  const { motion, isExiting } = useSplashIntro({ hasNativeSplashHidden, isReady, onExited });
  const { pose } = motion;
  const tileScale = [{ scaleX: pose.tileScaleX }, { scaleY: pose.tileScaleY }];

  return (
    <Animated.View
      pointerEvents={isExiting ? 'none' : 'auto'}
      style={[styles.overlay, { opacity: motion.layerOpacity }]}
      testID="splash-screen"
    >
      <Animated.View style={[styles.backdrop, { transform: tileScale }]} testID="splash-backdrop" />
      <SplashStrikeTile pose={pose} />
      <Animated.View
        style={[
          styles.caption,
          { opacity: pose.wordOpacity, transform: [{ translateY: pose.wordOffsetY }] },
        ]}
      >
        <Text allowFontScaling={false} style={styles.wordmark}>
          Beatset
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backdrop: {
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: BACKDROP_SIZE,
      height: BACKDROP_SIZE,
      marginTop: -BACKDROP_SIZE / 2,
      marginLeft: -BACKDROP_SIZE / 2,
      borderWidth: BACKDROP_BORDER,
      borderRadius: BACKDROP_BORDER + SPLASH_ICON_RADIUS - WINDOW_INSET,
      borderColor: theme.colors.background,
    },
    /** Hung off the midpoint so the icon itself never moves. */
    caption: {
      position: 'absolute',
      top: '50%',
      left: 0,
      right: 0,
      marginTop: SPLASH_ICON_SIZE / 2 + spacing.md,
      alignItems: 'center',
    },
    wordmark: {
      color: theme.colors.text,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.4,
    },
  });
