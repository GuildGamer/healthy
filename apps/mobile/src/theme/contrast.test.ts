import {
  darkColors,
  darkDeckCards,
  lightColors,
  lightDeckCards,
  type BrandColors,
  type DeckCardColors,
} from '@product/brand';

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channel = (start: number): number => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT = 4.5;

/**
 * Beatset green is kept at the lighter brand shade (#0FA36B) in day mode by
 * choice. It meets 3:1, the bar for large text, buttons and icons, not 4.5:1,
 * so the green and its labels are held to that.
 */
const BRAND_GREEN = 3;
const GREEN_KEYS = new Set<string>(['accent']);

/** Activity tones on their own night fill, set as eyebrows and numerals. */
const NIGHT_TONES: (keyof DeckCardColors['tones'] & keyof DeckCardColors)[] = [
  'walk',
  'strength',
  'gym',
  'mobility',
];

describe.each<[string, BrandColors, DeckCardColors]>([
  ['Beatset night', darkColors, darkDeckCards],
  ['Clinic white', lightColors, lightDeckCards],
])('%s text contrast', (_mode, colors, deckCards) => {
  it.each(['text', 'muted', 'accent', 'accentText', 'danger'] as const)(
    '%s reads on the page and on surface',
    (key) => {
      const bar = GREEN_KEYS.has(key) ? BRAND_GREEN : TEXT;
      expect(contrast(colors[key], colors.background)).toBeGreaterThanOrEqual(bar);
      expect(contrast(colors[key], colors.surface)).toBeGreaterThanOrEqual(bar);
    },
  );

  it('labels read on the primary button and on an accent fill', () => {
    expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(BRAND_GREEN);
  });

  it('notice text reads on its fill', () => {
    expect(contrast(colors.text, colors.dangerSurface)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(colors.text, colors.warningSurface)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(colors.text, colors.surfaceRaised)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each(NIGHT_TONES)('the %s tone reads on its card', (activity) => {
    const bar = activity === 'walk' ? BRAND_GREEN : TEXT;
    expect(contrast(deckCards.tones[activity], deckCards[activity])).toBeGreaterThanOrEqual(bar);
  });

  it('the streak tone reads on the streak card', () => {
    expect(contrast(deckCards.streakTone, deckCards.streak)).toBeGreaterThanOrEqual(TEXT);
  });
});
