import type { BadgeLevels } from '@product/contract';
import type { BadgeLevel, BadgeState, BadgeVisual } from './types';

/**
 * The number printed on the badge: the threshold of the level held (or of
 * bronze when not yet earned), or "×3" for a repeatable earned three times.
 */
export function badgeNumber(
  badge: BadgeVisual,
  level: BadgeLevel,
  state: BadgeState,
  count?: number,
): string {
  if (state === 'hidden') {
    return '';
  }
  if (badge.levels) {
    const index = state === 'earned' && level > 0 ? level - 1 : 0;
    const threshold = badge.levels.thresholds[index];
    return threshold === undefined ? '' : formatThreshold(threshold, badge.levels.unit);
  }
  if (state === 'earned' && count !== undefined && count > 1) {
    return `×${count}`;
  }
  return '';
}

export function formatThreshold(value: number, unit: BadgeLevels['unit']): string {
  switch (unit) {
    case 'seconds': {
      const minutes = Math.floor(value / 60);
      const seconds = value % 60;
      return `${minutes}:${String(seconds).padStart(2, '0')}`;
    }
    case 'metres':
      return `${Math.round(value / 1000)}K`;
    case 'reps':
    case 'days':
    case 'weeks':
    case 'days_moved':
    case 'best_days':
      return String(value);
  }
}
