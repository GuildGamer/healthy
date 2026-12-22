import {
  STICKER_RARITY_MIN_ACTIVE_MEMBERS,
  type StickerRarity,
  type StickerRarityBand,
} from '@product/contract';

export type StickerStatRow = {
  holders: number;
  activeMembers: number;
};

/** Common over 25%, Uncommon 5–25%, Rare 1–5%, Legendary under 1%. */
export function rarityBandFor(share: number): StickerRarityBand {
  if (share > 0.25) {
    return 'common';
  }

  if (share >= 0.05) {
    return 'uncommon';
  }

  if (share >= 0.01) {
    return 'rare';
  }

  return 'legendary';
}

/** Hide the percentage until enough members have played in the last 30 days. */
export function rarityFromStat(stat: StickerStatRow | null): StickerRarity | null {
  if (!stat || stat.activeMembers < STICKER_RARITY_MIN_ACTIVE_MEMBERS) {
    return null;
  }

  const share = stat.activeMembers === 0 ? 0 : stat.holders / stat.activeMembers;

  return {
    holders: stat.holders,
    activeMembers: stat.activeMembers,
    share,
    band: rarityBandFor(share),
  };
}
