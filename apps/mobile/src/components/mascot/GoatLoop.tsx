import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { GOAT_CLIPS } from './goat-assets';
import type { GoatActivity } from './goat-activity';

/** Width over height of every baked clip. */
export const GOAT_CLIP_ASPECT = 900 / 786;

interface GoatLoopProps {
  activity: GoatActivity;
  /** `tile` for a picker tile, `sheet` for the large view. */
  size: 'tile' | 'sheet';
  /** Hold the key pose instead of looping, such as an off-screen or inactive tile. */
  isPaused?: boolean;
  style?: StyleProp<ImageStyle>;
  /** When the clip has loaded and starts playing, for anything timed to its frames. */
  onLoad?: () => void;
  testID?: string;
}

/**
 * The figure (or the goat) doing an activity, on a loop. Decorative: the activity's name sits
 * beside it, so screen readers skip it. Reduce Motion shows the key pose.
 */
export function GoatLoop({
  activity,
  size,
  isPaused = false,
  style,
  onLoad,
  testID,
}: GoatLoopProps) {
  const isReduceMotionEnabled = useReduceMotion();
  const clips = GOAT_CLIPS[activity];
  const isStill = isPaused || isReduceMotionEnabled;
  const source =
    size === 'tile'
      ? isStill
        ? clips.tileStill
        : clips.tile
      : isStill
        ? clips.sheetStill
        : clips.sheet;

  return (
    <Image
      accessibilityElementsHidden
      autoplay={!isStill}
      contentFit="contain"
      importantForAccessibility="no-hide-descendants"
      onLoad={onLoad}
      source={source}
      style={[{ width: '100%', aspectRatio: GOAT_CLIP_ASPECT }, style]}
      testID={testID}
      transition={0}
    />
  );
}
