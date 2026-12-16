import Svg, { Path } from 'react-native-svg';
import { BEATSET_WORD_PATH } from './beatset-mark-paths';

/** Tight crop around the lettering, so the box has no empty lockup space. */
const VIEW_X = 4;
const VIEW_Y = 183;
const VIEW_WIDTH = 215;
const VIEW_HEIGHT = 51;

interface BeatsetWordmarkProps {
  color: string;
  /** Rendered height; the width follows the lettering's proportions. */
  height: number;
  testID?: string;
}

/** The "beatset" lettering from the logo, without the mark. */
export function BeatsetWordmark({ color, height, testID = 'beatset-wordmark' }: BeatsetWordmarkProps) {
  const width = Math.round((height * VIEW_WIDTH) / VIEW_HEIGHT);

  return (
    <Svg
      accessibilityLabel="Beatset"
      accessible
      fill="none"
      height={height}
      testID={testID}
      viewBox={`${VIEW_X} ${VIEW_Y} ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      width={width}
    >
      <Path d={BEATSET_WORD_PATH} fill={color} />
    </Svg>
  );
}
