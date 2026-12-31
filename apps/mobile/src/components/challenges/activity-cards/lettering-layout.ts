import { LETTERING_GLYPHS } from './lettering-glyphs';

/** The size the outlines are drawn at. */
const EM = 1000;
/** Height of a figure as a share of its size, for centring numbers. */
export const FIGURE_HEIGHT = 0.69;

export type LetteringGlyph = { d: string; x: number };

/** Any kind of space is the same gap, including the thin one iOS puts in a time. */
function glyphFor(char: string): { advance: number; d: string } | undefined {
  return LETTERING_GLYPHS[/\s/u.test(char) ? ' ' : char];
}

/** Whether every letter has an outline. Names people typed may not. */
export function canLetter(text: string): boolean {
  return [...text].every((char) => glyphFor(char) !== undefined);
}

/** Width at size 1. `tracking` is in ems, as a design tool gives it. */
export function letteringWidth(text: string, tracking = 0): number {
  const chars = [...text];
  const advance = chars.reduce((sum, char) => sum + (glyphFor(char)?.advance ?? 0) / EM, 0);
  return advance + tracking * Math.max(chars.length - 1, 0);
}

/** The largest size up to `max` at which `text` stays inside `width`. */
export function fitLettering(text: string, max: number, width: number, tracking = 0): number {
  const natural = letteringWidth(text, tracking);
  return natural > 0 ? Math.min(max, width / natural) : max;
}

/** Outlines in em units, each with where it starts. */
export function layoutLettering(text: string, tracking = 0): LetteringGlyph[] {
  const placed: LetteringGlyph[] = [];
  let x = 0;
  for (const char of text) {
    const glyph = glyphFor(char);
    if (!glyph) {
      continue;
    }
    if (glyph.d) {
      placed.push({ d: glyph.d, x });
    }
    x += glyph.advance + tracking * EM;
  }
  return placed;
}
