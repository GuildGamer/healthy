import { useEffect, useState } from 'react';
import { playBurstHaptic, playStrikeHaptic } from '@/lib/haptics';
import { markAppRevealed } from '@/lib/launch-reveal';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { SPLASH_MAX_HOLD_MS } from './constants/splash-intro';
import { createSplashIntroMotion } from './splash-intro-motion';

interface SplashIntroOptions {
  hasNativeSplashHidden: boolean;
  isReady: boolean;
  onExited: () => void;
}

function createMotion() {
  return createSplashIntroMotion({
    onStrike: () => void playStrikeHaptic(),
    onBurst: () => {
      markAppRevealed();
      void playBurstHaptic();
    },
  });
}

/**
 * Drives the splash timeline from launch state. The strike always starts as
 * the native splash hides; the overlay leaves on ready or after the maximum
 * hold, whichever comes first, bursting once the strike has landed.
 */
export function useSplashIntro({ hasNativeSplashHidden, isReady, onExited }: SplashIntroOptions) {
  const isReduceMotionEnabled = useReduceMotion();
  const [motion] = useState(createMotion);
  const [isExiting, setIsExiting] = useState(false);
  const [hasHeldTooLong, setHasHeldTooLong] = useState(false);

  // Declared before the exit effect: when launch is already ready, the strike
  // must have started for the exit to burst rather than fade.
  useEffect(() => {
    if (!hasNativeSplashHidden) {
      return;
    }

    motion.startIntro(isReduceMotionEnabled);
  }, [motion, hasNativeSplashHidden, isReduceMotionEnabled]);

  useEffect(() => {
    if (!hasNativeSplashHidden) {
      return;
    }

    const maxHold = setTimeout(() => setHasHeldTooLong(true), SPLASH_MAX_HOLD_MS);
    return () => clearTimeout(maxHold);
  }, [hasNativeSplashHidden]);

  useEffect(() => {
    if (!hasNativeSplashHidden || !(isReady || hasHeldTooLong)) {
      return;
    }

    setIsExiting(true);
    motion.exit(onExited);
  }, [motion, hasNativeSplashHidden, isReady, hasHeldTooLong, onExited]);

  useEffect(() => motion.stop, [motion]);

  return { motion, isExiting };
}
