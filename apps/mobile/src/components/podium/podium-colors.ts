import { darkColors, medalTones } from '@product/brand';
import { mixHex } from '@/theme';

/** A block's front, the lighter top it is seen from, and the number on it. */
export type PodiumColor = { front: string; top: string; ink: string };

const LIGHT_INK = '#FFFFFF';
const DARK_INK = darkColors.background;
const TOP_LIFT = 0.7;
/** How much of the activity's colour second and third place keep. */
const TONE_SHARE = { deep: [1, 0.66, 0.44], pale: [1, 0.55, 0.33] } as const;

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Navy or white, whichever reads better on the block. */
export function inkOn(front: string): string {
  return contrast(DARK_INK, front) >= contrast(LIGHT_INK, front) ? DARK_INK : LIGHT_INK;
}

function blockColor(front: string): PodiumColor {
  return { front, top: mixHex(front, LIGHT_INK, TOP_LIFT), ink: inkOn(front) };
}

/** Gold, silver, bronze: the weekly board, which belongs to no one activity. */
export const MEDAL_PODIUM: readonly PodiumColor[] = [
  medalTones.gold,
  medalTones.silver,
  medalTones.bronze,
].map(blockColor);

/** A group's own colour, strongest for first: deep steps at night, pale by day. */
export function tonePodium({
  tone,
  fill,
  isPale,
}: {
  tone: string;
  fill: string;
  isPale: boolean;
}): PodiumColor[] {
  return TONE_SHARE[isPale ? 'pale' : 'deep'].map((share) => blockColor(mixHex(tone, fill, share)));
}
