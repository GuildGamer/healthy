import { stickerDefinitionById, type StickerPendingEvent } from '@product/contract';

/** Design-preview Push-up power gold, matching announcement-preview.html. */
export function announcementPreviewEvent(): StickerPendingEvent {
  const sticker = stickerDefinitionById('pushup_power');
  if (!sticker) {
    throw new Error('Missing catalogue sticker pushup_power');
  }

  return {
    id: 'preview-pushup-power',
    stickerId: sticker.id,
    sticker,
    level: 3,
    sourceKind: 'practice_set',
    sourceId: 'preview',
    proofClipId: null,
    createdAt: '2026-12-17T10:00:00.000Z',
    rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
  };
}
