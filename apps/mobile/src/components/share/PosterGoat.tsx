import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type TextLayoutEventData,
} from 'react-native';

/** The goat on a share card. One goat per card. */
export type PosterGoatPose = 'flex' | 'celebrate';

const GOATS = {
  /** Flexing, with contact shadows under his shoes: he stands on the numeral. */
  flex: {
    source: require('../../../assets/mascot/share/goat-flex.webp'),
    aspect: 600 / 575,
    /** Where his feet are, as fractions of the image: centre x, sole y. */
    feetX: 0.525,
    soleY: 1 - 4.5 / 113,
  },
  /** The victory jump, no shadow: he is in the air. */
  celebrate: {
    source: require('../../../assets/mascot/share/goat-celebrate.webp'),
    aspect: 600 / 595,
    feetX: 0.5,
    soleY: 1,
  },
} as const;

/** Where the numeral's ink is, in the poster's type box: the cap top and the last glyph. */
export interface NumeralAnchor {
  capTop: number;
  lastGlyphCenter: number;
  lastGlyphWidth: number;
  right: number;
}

/** A piece of text above the numeral the goat must not cover. */
export interface PosterObstacle {
  x: number;
  width: number;
  bottom: number;
}

/**
 * Measures the hero numeral so the goat can stand on its glyphs, not on its
 * line box: pass `onLayout` and `onTextLayout` to the numeral's Text.
 */
export function useNumeralAnchor(value: string, fontSize: number) {
  const [box, setBox] = useState<{ x: number; y: number } | null>(null);
  const [line, setLine] = useState<TextLayoutEventData['lines'][number] | null>(null);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { x, y } = event.nativeEvent.layout;
    setBox({ x, y });
  }, []);
  const onTextLayout = useCallback((event: NativeSyntheticEvent<TextLayoutEventData>) => {
    setLine(event.nativeEvent.lines[0] ?? null);
  }, []);

  let anchor: NumeralAnchor | null = null;
  if (box && line && value.length > 0) {
    const capHeight = line.capHeight > 0 ? line.capHeight : fontSize * 0.72;
    const glyph = line.width / value.length;
    anchor = {
      capTop: box.y + line.y + line.ascender - capHeight,
      lastGlyphCenter: box.x + line.x + line.width - glyph / 2,
      lastGlyphWidth: glyph,
      right: box.x + line.x + line.width,
    };
  }
  return { anchor, onLayout, onTextLayout };
}

/**
 * Stands the goat on the numeral (flex: both shoes on the top of its last
 * glyph) or has him jump beside its top right (celebrate, no shadow).
 */
export function PosterGoat({
  pose,
  anchor,
  width,
  boxWidth,
  inset,
  obstacles = [],
}: {
  pose: PosterGoatPose;
  anchor: NumeralAnchor | null;
  width: number;
  /** The type box's width and its padding, so he never leaves the card's safe area. */
  boxWidth: number;
  inset: number;
  /** Text above the numeral (labels, a name): he never covers it, and may rise into the top padding elsewhere. */
  obstacles?: PosterObstacle[];
}) {
  if (!anchor) {
    return null;
  }
  const goat = GOATS[pose];
  const place = placeGoat(pose, anchor, width, boxWidth, inset, obstacles);
  if (!place) {
    return null;
  }
  const { left, top, size } = place;
  const height = size / goat.aspect;

  return (
    <View pointerEvents="none" style={[styles.goat, { left, top, width: size, height }]}>
      <Image accessibilityElementsHidden source={goat.source} style={styles.fill} />
    </View>
  );
}

/**
 * The biggest goat (up to `width`) that fits above the numeral without
 * covering any text: he may slide along the top of the last glyph to clear it.
 */
export function placeGoat(
  pose: PosterGoatPose,
  anchor: NumeralAnchor,
  width: number,
  boxWidth: number,
  inset: number,
  obstacles: PosterObstacle[],
): { left: number; top: number; size: number } | null {
  const goat = GOATS[pose];
  const lift = pose === 'flex' ? 0 : 0.06;
  // He may rise a little into the top padding, never past the card's edge area.
  const roof = inset * 0.4;
  let best: { left: number; top: number; size: number } | null = null;
  // Try his feet anywhere along the top of the last glyph, centre first.
  for (const slide of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
    let size = width;
    for (let i = 0; i < 4; i += 1) {
      const height = size / goat.aspect;
      const shift = slide * anchor.lastGlyphWidth;
      let left =
        pose === 'flex'
          ? anchor.lastGlyphCenter + shift - size * goat.feetX
          : anchor.right + shift - size * 0.2;
      left = Math.max(inset, Math.min(left, boxWidth - inset - size));
      // Kept inside the card, his feet must still be on the glyph.
      if (
        pose === 'flex' &&
        Math.abs(left + size * goat.feetX - anchor.lastGlyphCenter) > anchor.lastGlyphWidth / 2
      ) {
        break;
      }
      const ceiling = obstacles
        .filter((o) => o.x < left + size && o.x + o.width > left)
        .reduce((max, o) => Math.max(max, o.bottom + 4), roof);
      const room = anchor.capTop - ceiling;
      const fit = room / (1 / goat.aspect + lift);
      if (fit >= size) {
        const top =
          pose === 'flex'
            ? anchor.capTop - height * goat.soleY
            : anchor.capTop - height - size * lift;
        if (!best || size > best.size) {
          best = { left, top, size };
        }
        break;
      }
      size = fit;
      if (size < MIN_GOAT_WIDTH) {
        break;
      }
    }
  }
  return best;
}

/** Show the standing goat only on a short number with room above it (no facts strip, no route). */
export function posterHasGoatRoom(value: string, hasFacts: boolean, hasRoute: boolean): boolean {
  return /^\d/.test(value) && value.length <= 3 && !hasFacts && !hasRoute;
}

/** Smaller than this he stops reading as the goat. */
const MIN_GOAT_WIDTH = 60;

const styles = StyleSheet.create({
  goat: {
    position: 'absolute',
    zIndex: 2,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});
