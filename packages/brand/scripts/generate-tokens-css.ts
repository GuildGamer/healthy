/**
 * Writes src/tokens.css from the built brand values, so the CSS copy the
 * website vendors (scripts/sync-brand-tokens.sh) never drifts from the app.
 *
 * Usage: pnpm --filter @product/brand tokens:css
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  darkColors,
  darkDeckCards,
  duration,
  easing,
  fontSize,
  lineHeight,
  lightColors,
  lightDeckCards,
  radii,
  spacing,
  stagger,
} from '../src/index';

const kebab = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** Prettier writes hex colours in lower case; match it so the file stays formatted. */
const cssValue = (value: string): string => (value.startsWith('#') ? value.toLowerCase() : value);

const block = (selector: string, entries: [string, string][]): string =>
  `${selector} {\n${entries.map(([name, value]) => `  --${name}: ${cssValue(value)};`).join('\n')}\n}\n`;

function colorEntries(
  colors: Record<string, string>,
  deckCards: { tones: Record<string, string> } & Record<string, unknown>,
): [string, string][] {
  const entries: [string, string][] = Object.entries(colors).map(([name, value]) => [
    `color-${kebab(name)}`,
    value,
  ]);
  for (const [name, value] of Object.entries(deckCards)) {
    if (typeof value === 'string') {
      entries.push([`deck-${kebab(name)}`, value]);
    }
  }
  for (const [name, value] of Object.entries(deckCards.tones)) {
    entries.push([`tone-${kebab(name)}`, value]);
  }
  return entries;
}

const shared: [string, string][] = [
  ['font-sans', 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'],
  ['font-display', '"Archivo Black", system-ui, sans-serif'],
  ...Object.entries(fontSize).map(([name, value]) => [`font-size-${kebab(name)}`, `${value}px`]),
  ...Object.entries(lineHeight).map(([name, value]) => [
    `line-height-${kebab(name)}`,
    `${value}px`,
  ]),
  ...Object.entries(spacing).map(([name, value]) => [`space-${name}`, `${value}px`]),
  ...Object.entries(radii).map(([name, value]) => [`radius-${name}`, `${value}px`]),
  ...Object.entries(duration).map(([name, value]) => [`duration-${kebab(name)}`, `${value}ms`]),
  ['stagger', `${stagger}ms`],
  ...Object.entries(easing).map(([name, points]) => [
    `ease-${kebab(name)}`,
    `cubic-bezier(${points.join(', ')})`,
  ]),
];

const css = [
  '/* Generated from packages/brand by scripts/generate-tokens-css.ts. Do not edit by hand. */\n',
  '/* Beatset night is the default; Clinic white applies with [data-theme="light"] or the system setting. */\n',
  block(':root', [...colorEntries({ ...darkColors }, { ...darkDeckCards }), ...shared]),
  block('[data-theme="light"]', colorEntries({ ...lightColors }, { ...lightDeckCards })),
  `@media (prefers-color-scheme: light) {\n  ${block(
    ':root:not([data-theme="dark"])',
    colorEntries({ ...lightColors }, { ...lightDeckCards }),
  )
    .replace(/\n/g, '\n  ')
    .trimEnd()}\n}\n`,
].join('\n');

writeFileSync(fileURLToPath(new URL('../src/tokens.css', import.meta.url)), css);
console.log('+ wrote packages/brand/src/tokens.css');
