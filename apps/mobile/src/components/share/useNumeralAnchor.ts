import { useCallback, useState } from 'react';
import type { LayoutChangeEvent, NativeSyntheticEvent, TextLayoutEventData } from 'react-native';

/** Where the numeral's ink is, in the poster's type box: the cap top and the last glyph. */
export interface NumeralAnchor {
  capTop: number;
  lastGlyphCenter: number;
  lastGlyphWidth: number;
  right: number;
}

/**
 * Measures the hero numeral so a word sticker can sit on its glyphs, not on its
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
