import { describe, expect, it } from 'vitest';
import {
  BADGE_ACTIVE_IDS,
  BADGE_CATALOGUE,
  badgeDefinitionById,
  badgeDefinitionSchema,
  badgesDetailInputSchema,
  badgesMarkSeenInputSchema,
  badgesPinInputSchema,
  isBadgeActive,
} from './badges.js';

describe('BADGE_CATALOGUE', () => {
  it('parses every entry and keeps ids unique', () => {
    for (const badge of BADGE_CATALOGUE) {
      expect(badgeDefinitionSchema.parse(badge).id).toBe(badge.id);
    }
    const ids = BADGE_CATALOGUE.map((badge) => badge.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('opens with the five badges members can earn', () => {
    expect(BADGE_CATALOGUE.slice(0, 5).map((badge) => badge.id)).toEqual([...BADGE_ACTIVE_IDS]);
    expect(BADGE_CATALOGUE.filter((badge) => isBadgeActive(badge.id))).toHaveLength(5);
  });

  it('keeps retired badges so earned ones still have a name', () => {
    for (const id of ['pushup_power', 'year_one', 'giant_slayer', 'december_100_2026']) {
      expect(badgeDefinitionById(id)?.name).toBeTruthy();
      expect(isBadgeActive(id)).toBe(false);
    }
  });

  it('ties no active badge to one activity', () => {
    for (const id of BADGE_ACTIVE_IDS) {
      expect(badgeDefinitionById(id)?.metric).toBeNull();
    }
  });
});

describe('badge procedure inputs', () => {
  it('accepts a catalogue id on detail and pin, and a null pin to clear', () => {
    expect(badgesDetailInputSchema.parse({ id: 'pushup_power' }).id).toBe('pushup_power');
    expect(badgesPinInputSchema.parse({ badgeId: 'champion' }).badgeId).toBe('champion');
    expect(badgesPinInputSchema.parse({ badgeId: null }).badgeId).toBeNull();
  });

  it('refuses an empty seen list', () => {
    expect(badgesMarkSeenInputSchema.safeParse({ eventIds: [] }).success).toBe(false);
  });
});
