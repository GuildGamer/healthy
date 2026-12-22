import type { MatchMetric } from '@product/contract';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { sampleHandoverTrack } from './handover-sample';
import { HANDOVER } from './handover-track';
import { Sticker } from './Sticker';
import type { StickerLevel, StickerVisual } from './types';

interface HandoverStickerProps {
  elapsedMs: SharedValue<number>;
  scale: number;
  originY: number;
  layer: 'behind' | 'front' | 'rest';
  sticker: StickerVisual;
  level: StickerLevel;
  shine: boolean;
  contestMetric?: MatchMetric;
}

/** The flying sticker, sampled from `HANDOVER_TRACK` on the UI thread. */
export function HandoverSticker({
  elapsedMs,
  scale,
  originY,
  layer,
  sticker,
  level,
  shine,
  contestMetric,
}: HandoverStickerProps) {
  const restSize = HANDOVER.rest.size * scale;

  const style = useAnimatedStyle(() => {
    const pose =
      layer === 'rest'
        ? sampleHandoverTrack(Number.POSITIVE_INFINITY)
        : sampleHandoverTrack(elapsedMs.value);
    const size = pose.size * scale;
    const visible =
      layer === 'rest' ||
      (layer === 'behind' ? !pose.front && pose.size > 0 : pose.front && pose.size > 0);

    return {
      opacity: visible ? 1 : 0,
      transform: [
        // The view is a rest-size box scaled about its own centre, so centre that box on the track point.
        { translateX: pose.x * scale - restSize / 2 },
        { translateY: originY + pose.y * scale - restSize / 2 },
        { rotate: `${pose.rot}deg` },
        { scale: restSize === 0 ? 0 : size / restSize },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.base, { width: restSize, height: restSize }, style]}
    >
      <Sticker
        contestMetric={contestMetric}
        level={level}
        shine={shine}
        size={restSize}
        state="earned"
        sticker={sticker}
      />
    </Animated.View>
  );
}

const styles = {
  base: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
  },
};
