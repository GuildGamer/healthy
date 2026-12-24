import { badgeDefinitionById } from '@product/contract';
import { Badge } from './Badge';

const PINNED_SIZE = 20;

/** The badge a member pinned next to their name, 20 pt on a group board. */
export function PinnedBadge({ badgeId }: { badgeId: string | null | undefined }) {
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
      contestMetric={badge.metric ?? undefined}
      level={0}
      size={PINNED_SIZE}
      state="earned"
      badge={badge}
    />
  );
}
