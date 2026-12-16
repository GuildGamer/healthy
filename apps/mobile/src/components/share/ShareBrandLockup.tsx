import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { BEATSET_MARK_PATH, BEATSET_WORD_PATH } from '@/components/icons';

/** ViewBox of the website lockup (mark stacked on the word). */
const VIEW_WIDTH = 219;
const VIEW_HEIGHT = 250;

/** Height that keeps the word near the old 13px brand label. */
export const SHARE_BRAND_LOCKUP_HEIGHT = 40;
export const SHARE_BRAND_LOCKUP_WIDTH = Math.round(
  (SHARE_BRAND_LOCKUP_HEIGHT * VIEW_WIDTH) / VIEW_HEIGHT,
);

/**
 * Beatset lockup for share posters. Tint follows the card ink so Clinic gets
 * navy and every night fill gets white (or the honor cream / gold ink).
 */
export function ShareBrandLockup({
  color,
  height = SHARE_BRAND_LOCKUP_HEIGHT,
  testID = 'share-brand-lockup',
}: {
  color: string;
  height?: number;
  testID?: string;
}) {
  const width = Math.round((height * VIEW_WIDTH) / VIEW_HEIGHT);

  return (
    <Svg
      accessibilityLabel="Beatset"
      accessible
      fill="none"
      height={height}
      testID={testID}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      width={width}
    >
      <Defs>
        <ClipPath id="share-brand-mark-clip">
          <Rect height={166.927} transform="translate(29)" width={161} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#share-brand-mark-clip)">
        <Path d={BEATSET_MARK_PATH} fill={color} />
      </G>
      <Path d={BEATSET_WORD_PATH} fill={color} />
    </Svg>
  );
}
