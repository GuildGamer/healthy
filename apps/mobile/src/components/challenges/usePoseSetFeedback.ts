import { useEffect, useRef, useState } from 'react';
import { playDoneHaptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import {
  holdCountdownSecond,
  poseSetMilestonesCrossed,
  type PoseSetMilestoneKind,
  type PoseSetMilestoneThresholds,
} from './pose-set-crossings';
import type { PoseSessionPhase } from './usePoseSession';

type UsePoseSetFeedbackInput = {
  phase: PoseSessionPhase;
  count: number;
  isHold: boolean;
  thresholds: PoseSetMilestoneThresholds;
  /** Challenge daily target — drives HUD pulse once. */
  hudTarget: number;
};

/**
 * Camera-set sounds and milestone celebrations. Each of target / beat / best
 * fires at most once per counting phase.
 */
export function usePoseSetFeedback(input: UsePoseSetFeedbackInput) {
  const { phase, count, isHold, thresholds, hudTarget } = input;
  const previousCountRef = useRef(0);
  const firedRef = useRef<Record<PoseSetMilestoneKind, boolean>>({
    target: false,
    beat: false,
    best: false,
  });
  const holdTickRef = useRef<number | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState(0);
  const [targetPulseKey, setTargetPulseKey] = useState(0);

  useEffect(() => {
    if (phase !== 'counting') {
      previousCountRef.current = 0;
      firedRef.current = { target: false, beat: false, best: false };
      holdTickRef.current = null;
      return;
    }

    const previous = previousCountRef.current;
    if (count > previous) {
      void playSound('click');
    }

    if (isHold) {
      const holdTarget = thresholds.target ?? thresholds.beat ?? null;
      if (holdTarget != null && holdTarget > 0) {
        const tickSecond = holdCountdownSecond({
          elapsedSeconds: count,
          targetSeconds: holdTarget,
          lastAnnouncedSecond: holdTickRef.current,
        });
        if (tickSecond != null) {
          holdTickRef.current = tickSecond;
          void playSound('count');
        }
      }
    }

    const crossed = poseSetMilestonesCrossed({
      previousCount: previous,
      nextCount: count,
      thresholds,
    });

    for (const kind of crossed) {
      if (firedRef.current[kind]) {
        continue;
      }

      firedRef.current[kind] = true;
      void playSound('chime');
      void playDoneHaptic();
      setConfettiBurstKey((key) => key + 1);

      if (kind === 'target' && hudTarget > 0 && previous < hudTarget && count >= hudTarget) {
        setTargetPulseKey((key) => key + 1);
      }
    }

    previousCountRef.current = count;
  }, [count, hudTarget, isHold, phase, thresholds]);

  return { confettiBurstKey, targetPulseKey };
}