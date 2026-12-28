import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  type SharedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {
  RIM_IDLE_DELAY_MS,
  RIM_IDLE_EVERY_MS,
  RIM_LANDING_LEAD_MS,
  RIM_LANDING_MS,
  RIM_RUN_MS,
  RIM_SETTLE_MS,
} from './rim-light';

export interface RimLight {
  /** Where the new metal ends right now, in degrees from the top corner. */
  angle: SharedValue<number>;
  /** Milliseconds since the metal stopped. Negative just before it does. */
  sinceLanding: SharedValue<number>;
  /** Milliseconds since the latest quiet sweep began. Negative until the first. */
  sinceSweep: SharedValue<number>;
}

/**
 * Three clocks for the rim: the run, the landing, then a quiet sweep on a
 * loop. With Reduce Motion the metal is simply in place and nothing flashes.
 */
export function useRimLight(target: number, reduceMotion: boolean): RimLight {
  const angle = useSharedValue(0);
  const sinceLanding = useSharedValue(-RIM_LANDING_LEAD_MS);
  const sinceSweep = useSharedValue(-1);

  useEffect(() => {
    sinceLanding.value = -RIM_LANDING_LEAD_MS;
    sinceSweep.value = -1;

    if (reduceMotion || target <= 0) {
      angle.value = target;
      return;
    }

    angle.value = 0;
    angle.value = withDelay(
      RIM_SETTLE_MS,
      withTiming(target, { duration: RIM_RUN_MS, easing: Easing.bezier(0.5, 0, 0.2, 1) }),
    );
    sinceLanding.value = withDelay(
      RIM_SETTLE_MS + RIM_RUN_MS - RIM_LANDING_LEAD_MS,
      withTiming(RIM_LANDING_MS - RIM_LANDING_LEAD_MS, {
        duration: RIM_LANDING_MS,
        easing: Easing.linear,
      }),
    );
    sinceSweep.value = withDelay(
      RIM_IDLE_DELAY_MS,
      withRepeat(
        withTiming(RIM_IDLE_EVERY_MS, { duration: RIM_IDLE_EVERY_MS, easing: Easing.linear }),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(angle);
      cancelAnimation(sinceLanding);
      cancelAnimation(sinceSweep);
    };
  }, [angle, reduceMotion, sinceLanding, sinceSweep, target]);

  return { angle, sinceLanding, sinceSweep };
}
