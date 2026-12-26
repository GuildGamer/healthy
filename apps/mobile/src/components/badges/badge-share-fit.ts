/** Conservative bold width so a long stat shrinks instead of clipping. */
const BOLD_GLYPH_WIDTH = 0.62;

/** Shrink a stat only when a conservative width would cross the column. */
export function fittedStatFontSize(value: string, columnWidth: number, fontSize: number): number {
  const estimatedWidth = value.length * fontSize * BOLD_GLYPH_WIDTH;
  if (columnWidth <= 0 || estimatedWidth <= columnWidth) {
    return fontSize;
  }

  return fontSize * (columnWidth / estimatedWidth);
}
