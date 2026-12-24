import { badgeDefinitionById } from '@product/contract';
import { Badge } from './Badge';
import type { BadgeLevel } from './types';

const PINNED_SIZE = 20;

/** The badge a member pinned next to their name, 20 pt on a group board. */
export function PinnedBadge({
  badgeId,
  level = 0,
}: {
  badgeId: string | null | undefined;
  level?: number | null;
}) {
  if (!badgeId) {
    return null;
  }

  const badge = badgeDefinitionById(badgeId);
  if (!badge) {
    return null;
  }

  return (
    <Badge
      accessibilityLabel={badge.name}
      level={asLevel(level)}
      size={PINNED_SIZE}
      state="earned"
      badge={badge}
    />
  );
}

function asLevel(level: number | null | undefined): BadgeLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
