import type { BadgeLevel, BadgeRim } from './types';

export function rimForLevel(level: BadgeLevel): BadgeRim | null {
  if (level === 1) {
    return 'bronze';
  }

  if (level === 2) {
    return 'silver';
  }

  if (level === 3) {
    return 'gold';
  }

  return null;
}

/** Scale a badge layer about the shape centre (50, 52). */
export function badgeInsetTransform(scale: number): string {
  return `translate(50 52) scale(${scale}) translate(-50 -52)`;
}
