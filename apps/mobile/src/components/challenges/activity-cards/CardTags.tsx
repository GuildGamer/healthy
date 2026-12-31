import { darkDeckCards } from '@product/brand';
import { G, Rect } from 'react-native-svg';
import { CARD_CREAM, CARD_INK, CARD_SHADOW_OPACITY } from './card-colors';
import type { ActivityCardTag } from './card-content';
import { CARD_WIDTH } from './CardSurface';
import { fitLettering, letteringWidth } from './lettering-layout';
import { Lettering } from './Lettering';

const HEIGHT = 40;
const PAD = 15;
const EDGE = 4;
/** Room beside the wordmark plate, whatever the activity is called. */
const TEXT_WIDTH = 156;
const TRACKING = -0.02;
/** From the bottom up, so a lone tag lines up with the wordmark. */
const SPOTS = {
  one: [{ y: 377, right: 22, tilt: 4 }],
  two: [
    { y: 342, right: 18, tilt: 4 },
    { y: 384, right: 28, tilt: -3 },
  ],
};

/** The one or two facts stuck beside the wordmark of a week, a month or a year. */
export function CardTags({ tags }: { tags: readonly ActivityCardTag[] }) {
  const spots = tags.length > 1 ? SPOTS.two : SPOTS.one;

  return (
    <G testID="share-card-tags">
      {spots.map((spot, index) => {
        const tag = tags[index];
        if (!tag) {
          return null;
        }
        const size = fitLettering(tag.text, tags.length > 1 ? 17 : 19, TEXT_WIDTH, TRACKING);
        const width = letteringWidth(tag.text, TRACKING) * size + PAD * 2;
        const place = `translate(${CARD_WIDTH - spot.right - width} ${spot.y}) rotate(${spot.tilt} ${width / 2} ${HEIGHT / 2})`;
        const box = { width, height: HEIGHT, rx: 13 };
        return (
          <G key={tag.text}>
            <G opacity={CARD_SHADOW_OPACITY} transform={`translate(0 5) ${place}`}>
              <Rect {...box} fill={CARD_INK} />
            </G>
            <G transform={place}>
              <Rect {...box} fill={CARD_CREAM} />
              <Rect
                fill={tag.kind ? darkDeckCards.tones[tag.kind] : CARD_CREAM}
                height={HEIGHT - EDGE * 2}
                rx={13 - EDGE}
                width={width - EDGE * 2}
                x={EDGE}
                y={EDGE}
              />
              <Lettering
                anchor="middle"
                fill={CARD_INK}
                size={size}
                text={tag.text}
                tracking={TRACKING}
                x={width / 2}
                y={HEIGHT / 2 + size * 0.35}
              />
            </G>
          </G>
        );
      })}
    </G>
  );
}
