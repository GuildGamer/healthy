import { describe, expect, it } from 'vitest';
import { rarityBandFor, rarityFromStat } from './rarity-from-stat.js';

describe('rarityBandFor', () => {
  it('maps the four bands from the share of active members', () => {
    expect(rarityBandFor(0.4)).toBe('common');
    expect(rarityBandFor(0.25)).toBe('uncommon');
    expect(rarityBandFor(0.05)).toBe('uncommon');
    expect(rarityBandFor(0.049)).toBe('rare');
    expect(rarityBandFor(0.01)).toBe('rare');
    expect(rarityBandFor(0.009)).toBe('legendary');
  });
});

describe('rarityFromStat', () => {
  it('hides rarity under 1,000 active members', () => {
    expect(rarityFromStat({ holders: 12, activeMembers: 999 })).toBeNull();
    expect(rarityFromStat(null)).toBeNull();
  });

  it('returns the share once the snapshot is large enough', () => {
    expect(rarityFromStat({ holders: 24, activeMembers: 1_000 })).toEqual({
      holders: 24,
      activeMembers: 1_000,
      share: 0.024,
      band: 'rare',
    });
  });
});
