import { darkDeckCards } from '@product/brand';
import { G, Path, Rect } from 'react-native-svg';
import type { DeckCardKind } from '@/components/deck';
import { CARD_CREAM, CARD_INK } from './card-colors';

const ASPECT = 1.34;
/** How much of each card the next one leaves showing. */
const STEP = 0.62;
const TILT = 8;

/** The cards finished in a day, fanned out in their activity colours. The one in front is ticked. */
export function DayCards({
  kinds,
  x,
  y,
  width,
  edge,
}: {
  kinds: readonly DeckCardKind[];
  /** The middle of the fan. */
  x: number;
  y: number;
  width: number;
  edge: number;
}) {
  const height = width * ASPECT;
  const middle = (kinds.length - 1) / 2;
  const box = { x: -width / 2, y: -height / 2, width, height, rx: width * 0.2 };

  return (
    <G testID="share-card-day-cards">
      {kinds.map((kind, index) => {
        const offset = index - middle;
        const left = x + offset * width * STEP;
        const top = y + Math.abs(offset) * width * 0.07;
        const tilt = `rotate(${offset * TILT})`;
        return (
          <G key={`${kind}-${index}`}>
            <G opacity={0.24} transform={`translate(${left} ${top + width * 0.07}) ${tilt}`}>
              <Rect {...box} fill={CARD_INK} />
            </G>
            <G transform={`translate(${left} ${top}) ${tilt}`}>
              <Rect {...box} fill={CARD_CREAM} />
              <Rect
                fill={darkDeckCards.tones[kind]}
                height={height - edge * 2}
                rx={Math.max(width * 0.2 - edge, 2)}
                width={width - edge * 2}
                x={box.x + edge}
                y={box.y + edge}
              />
              {index === kinds.length - 1 ? (
                <Path
                  d="M-7 .5l4.5 4.5L7-4.5"
                  fill="none"
                  stroke={CARD_INK}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  transform={`scale(${width / 46})`}
                />
              ) : null}
            </G>
          </G>
        );
      })}
    </G>
  );
}
