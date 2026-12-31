import { G, Path } from 'react-native-svg';
import { layoutLettering, letteringWidth } from './lettering-layout';

const EM = 1000;

/** A line of Archivo Black drawn as shapes, inside a card's `Svg`. */
export function Lettering({
  text,
  x,
  y,
  size,
  fill,
  tracking = 0,
  anchor = 'start',
  outline,
}: {
  text: string;
  x: number;
  /** The baseline. */
  y: number;
  size: number;
  fill: string;
  tracking?: number;
  anchor?: 'start' | 'middle';
  /** A die-cut edge around the letters. `width` counts both sides of the line. */
  outline?: { color: string; width: number };
}) {
  const glyphs = layoutLettering(text, tracking);
  const scale = size / EM;
  const left = anchor === 'middle' ? x - (letteringWidth(text, tracking) * size) / 2 : x;

  return (
    <G transform={`translate(${left} ${y}) scale(${scale})`}>
      {outline
        ? glyphs.map((glyph, index) => (
            <Path
              d={glyph.d}
              fill={outline.color}
              key={`edge-${index}`}
              stroke={outline.color}
              strokeLinejoin="round"
              strokeWidth={outline.width / scale}
              transform={`translate(${glyph.x} 0)`}
            />
          ))
        : null}
      {glyphs.map((glyph, index) => (
        <Path d={glyph.d} fill={fill} key={index} transform={`translate(${glyph.x} 0)`} />
      ))}
    </G>
  );
}
