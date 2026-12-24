import {
  BADGE_RARITY_MIN_ACTIVE_MEMBERS,
  type BadgeRarity,
  type BadgeRarityBand,
} from '@product/contract';

export type BadgeStatRow = {
  holders: number;
  activeMembers: number;
};

/** Common over 25%, Uncommon 5–25%, Rare 1–5%, Legendary under 1%. */
export function rarityBandFor(share: number): BadgeRarityBand {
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
export function rarityFromStat(stat: BadgeStatRow | null): BadgeRarity | null {
  if (!stat || stat.activeMembers < BADGE_RARITY_MIN_ACTIVE_MEMBERS) {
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
