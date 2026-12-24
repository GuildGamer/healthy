import { badgeDefinitionById, type BadgePendingEvent } from '@product/contract';

/** Design-preview Push-up power gold, matching announcement-preview.html. */
export function announcementPreviewEvent(): BadgePendingEvent {
  const badge = badgeDefinitionById('pushup_power');
  if (!badge) {
    throw new Error('Missing catalogue badge pushup_power');
  }

  return {
    id: 'preview-pushup-power',
    badgeId: badge.id,
    badge,
    level: 3,
    sourceKind: 'practice_set',
    sourceId: 'preview',
    proofClipId: null,
    createdAt: '2026-12-17T10:00:00.000Z',
    rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
  };
}
