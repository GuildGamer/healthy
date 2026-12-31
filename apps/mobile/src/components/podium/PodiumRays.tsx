import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/theme';

const RADIUS = 250;
const PAGE_GUTTER = 20;
const RAY_COUNT = 30;
const RAY_SPREAD = (5 * Math.PI) / 180;

function rayPath(index: number): string {
  const start = (index / RAY_COUNT) * Math.PI * 2;
  const point = (angle: number) =>
    `${(RADIUS + Math.sin(angle) * RADIUS).toFixed(1)} ${(RADIUS - Math.cos(angle) * RADIUS).toFixed(1)}`;
  return `M${RADIUS} ${RADIUS}L${point(start)}L${point(start + RAY_SPREAD)}Z`;
}

const RAYS = Array.from({ length: RAY_COUNT }, (_, index) => rayPath(index)).join('');

/** Quiet rays behind the podium, gone before they reach the nav or the list. */
export function PodiumRays({
  centerY,
  color,
  gutter = PAGE_GUTTER,
}: {
  centerY: number;
  /** A page in another colour brings its own rays. */
  color?: string;
  /** How far the rays reach past their parent on each side. */
  gutter?: number;
}) {
  const { colors } = useTheme();
  const ink = color ?? colors.border;
  const opacity = color ? 1 : 0.6;
  const id = `rays${useId().replace(/:/g, '')}`;

  return (
    <View
      pointerEvents="none"
      style={[styles.window, { top: centerY - RADIUS, left: -gutter, right: -gutter }]}
    >
      <Svg height={RADIUS * 2} style={styles.rays} width={RADIUS * 2}>
        <Defs>
          <RadialGradient cx={RADIUS} cy={RADIUS} gradientUnits="userSpaceOnUse" id={id} r={RADIUS}>
            <Stop offset="0.3" stopColor={ink} stopOpacity={opacity} />
            <Stop offset="1" stopColor={ink} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d={RAYS} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Ends with the blocks, so no ray runs on under the list. */
  window: {
    position: 'absolute',
    bottom: 0,
    overflow: 'hidden',
  },
  rays: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -RADIUS,
  },
});
