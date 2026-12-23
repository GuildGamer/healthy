import { stickerDefinitionById, type StickerPendingEvent } from '@product/contract';
import { announcementContent, formatRarityPercent } from './announcement-content';

function event(overrides: Partial<StickerPendingEvent> = {}): StickerPendingEvent {
  const sticker = stickerDefinitionById('pushup_power');
  if (!sticker) {
    throw new Error('missing pushup_power');
  }

  return {
    id: 'evt-1',
    stickerId: sticker.id,
    sticker,
    level: 3,
    sourceKind: 'practice_set',
    sourceId: 'set-1',
    proofClipId: null,
    createdAt: '2026-12-17T10:00:00.000Z',
    rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
    ...overrides,
  };
}

describe('announcementContent', () => {
  it('uses rarity as the numeral when the snapshot is large enough', () => {
    const content = announcementContent(event());
    expect(content.name).toBe('Push-up power');
    expect(content.eyebrow).toBe('Push-ups');
    expect(content.numeral).toEqual({
      value: '3%',
      caption: 'of members have this one',
      rarityShare: 0.024,
    });
    expect(content.ladder?.map((disc) => disc.held)).toEqual([true, true, true]);
    expect(content.ladder?.[2]?.isNew).toBe(true);
    expect(content.proof).toContain('Counted by the camera');
  });

  it('falls back to the level number when there is no rarity', () => {
    const content = announcementContent(event({ rarity: null }));
    expect(content.numeral.value).toBe('100');
    expect(content.numeral.caption).toBe('push-ups in one set');
  });
});

describe('formatRarityPercent', () => {
  it('rounds up to a whole percentage', () => {
    expect(formatRarityPercent(0.024)).toBe('3%');
    expect(formatRarityPercent(0.12)).toBe('12%');
    expect(formatRarityPercent(0.121)).toBe('13%');
    expect(formatRarityPercent(0.001)).toBe('1%');
  });

  it('keeps exact figures exact', () => {
    expect(formatRarityPercent(0.03)).toBe('3%');
    expect(formatRarityPercent(0.07)).toBe('7%');
    expect(formatRarityPercent(0.29)).toBe('29%');
    expect(formatRarityPercent(1)).toBe('100%');
    expect(formatRarityPercent(0)).toBe('0%');
  });
});
