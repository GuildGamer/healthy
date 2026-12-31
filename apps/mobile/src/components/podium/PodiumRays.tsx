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

/** The rays alone, fading out at `radius`. Whoever draws them places and moves them. */
export function RayBurst({
  color,
  radius,
  opacity = 1,
}: {
  color: string;
  radius: number;
  opacity?: number;
}) {
  const id = `rays${useId().replace(/:/g, '')}`;
  return (
    <Svg height={radius * 2} viewBox={`0 0 ${RADIUS * 2} ${RADIUS * 2}`} width={radius * 2}>
      <Defs>
        <RadialGradient cx={RADIUS} cy={RADIUS} gradientUnits="userSpaceOnUse" id={id} r={RADIUS}>
          <Stop offset="0.3" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Path d={RAYS} fill={`url(#${id})`} />
    </Svg>
  );
}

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

  return (
    <View
      pointerEvents="none"
      style={[styles.window, { top: centerY - RADIUS, left: -gutter, right: -gutter }]}
    >
      <View style={styles.rays}>
        <RayBurst color={color ?? colors.border} opacity={color ? 1 : 0.6} radius={RADIUS} />
      </View>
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
