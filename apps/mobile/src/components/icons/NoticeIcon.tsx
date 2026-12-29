import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

/** What a message is about. */
export type NoticeIconName =
  | 'check'
  | 'alert'
  | 'lock'
  | 'mail'
  | 'camera'
  | 'clock'
  | 'star'
  | 'offline';

interface NoticeIconProps {
  name: NoticeIconName;
  /** The disc. */
  color: string;
  /** The drawing cut out of the disc. */
  glyphColor: string;
  size?: number;
}

/** The tick and the exclamation mark lean the way the Beatset lettering does. */
const WORDMARK_LEAN = 'translate(1.9 0) skewX(-9)';

/**
 * The icons messages use: a solid disc with a bold shape cut out of it, on the
 * same 24-point grid as `Glyph` but heavier, so they read at a glance.
 */
export function NoticeIcon({ name, color, glyphColor, size = 24 }: NoticeIconProps) {
  return (
    <Svg fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <Circle cx={12} cy={12} fill={color} r={12} />
      {DRAWINGS[name]({ disc: color, glyph: glyphColor })}
    </Svg>
  );
}

interface Paint {
  disc: string;
  glyph: string;
}

function Stroke({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <Path d={d} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={width} />
  );
}

const DRAWINGS: Record<NoticeIconName, (paint: Paint) => ReactNode> = {
  check: ({ glyph }) => (
    <G transform={WORDMARK_LEAN}>
      <Stroke color={glyph} d="M7.2 12.4l3.4 3.5 6.2-7.6" width={2.5} />
    </G>
  ),
  alert: ({ glyph }) => (
    <G transform={WORDMARK_LEAN}>
      <Path
        d="M10.35 6.7a1.65 1.65 0 0 1 3.3 0l-.55 6.1a1.1 1.1 0 0 1-2.2 0z"
        fill={glyph}
      />
      <Circle cx={12} cy={17.1} fill={glyph} r={1.6} />
    </G>
  ),
  lock: ({ glyph }) => (
    <>
      <Rect fill={glyph} height={7.2} rx={2} width={10} x={7} y={10.8} />
      <Stroke color={glyph} d="M9.2 11V9.2a2.8 2.8 0 0 1 5.6 0V11" width={2} />
    </>
  ),
  mail: ({ disc, glyph }) => (
    <>
      <Rect fill={glyph} height={9} rx={2} width={12.4} x={5.8} y={7.6} />
      <Stroke color={disc} d="M7.4 9.7 12 13.1l4.6-3.4" width={1.7} />
    </>
  ),
  camera: ({ disc, glyph }) => (
    <>
      <Path
        d="M9.4 6.8h5.2l1 1.7h1.2a1.8 1.8 0 0 1 1.8 1.8v5a1.8 1.8 0 0 1-1.8 1.8H7.2a1.8 1.8 0 0 1-1.8-1.8v-5a1.8 1.8 0 0 1 1.8-1.8h1.2z"
        fill={glyph}
      />
      <Circle cx={12} cy={12.7} fill={disc} r={2.3} />
    </>
  ),
  clock: ({ glyph }) => <Stroke color={glyph} d="M12 6.5v5.8l3.7 2.3" width={2.4} />,
  star: ({ glyph }) => (
    <Path
      d="m12 5.7 1.95 3.95 4.35.63-3.15 3.07.75 4.33L12 15.63l-3.9 2.05.75-4.33L5.7 10.28l4.35-.63z"
      fill={glyph}
      stroke={glyph}
      strokeLinejoin="round"
      strokeWidth={1}
    />
  ),
  offline: ({ disc, glyph }) => (
    <>
      <Path
        d="M8.2 16.6a3.5 3.5 0 0 1-.5-6.96 4.7 4.7 0 0 1 8.95.9 3.05 3.05 0 0 1-.35 6.06z"
        fill={glyph}
      />
      <Path d="M6.6 6.2 17.6 18.6" stroke={disc} strokeWidth={4.6} />
      <Stroke color={glyph} d="M7.2 6.6 17.2 18" width={1.8} />
    </>
  ),
};
