import { describe, expect, it } from 'vitest';
import {
  BADGE_CATALOGUE,
  BADGE_LAUNCH_CATALOGUE,
  BADGE_LAUNCH_COUNT,
  BADGE_LIMITED_CATALOGUE,
  badgeDefinitionById,
  badgeDefinitionSchema,
  badgesDetailInputSchema,
  badgesMarkSeenInputSchema,
  badgesPinInputSchema,
} from './badges.js';

describe('BADGE_LAUNCH_CATALOGUE', () => {
  it('holds the 26 launch badges with unique ids', () => {
    expect(BADGE_LAUNCH_CATALOGUE).toHaveLength(BADGE_LAUNCH_COUNT);
    const ids = BADGE_LAUNCH_CATALOGUE.map((badge) => badge.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('parses every launch entry against the catalogue schema', () => {
    for (const badge of BADGE_LAUNCH_CATALOGUE) {
      expect(badgeDefinitionSchema.parse(badge).id).toBe(badge.id);
    }
  });

  it('keeps hidden badges in the hidden group and nowhere else', () => {
    for (const badge of BADGE_LAUNCH_CATALOGUE) {
      expect(badge.hidden).toBe(badge.group === 'hidden');
    }
    expect(BADGE_LAUNCH_CATALOGUE.filter((badge) => badge.hidden)).toHaveLength(7);
  });

  it('gives every strength ladder bronze, silver and gold thresholds', () => {
    const ladders = BADGE_LAUNCH_CATALOGUE.filter((badge) => badge.group === 'strength');
    expect(ladders).toHaveLength(9);
    expect(badgeDefinitionById('pushup_power')?.levels).toEqual({
      unit: 'reps',
      thresholds: [40, 75, 100],
    });
    expect(badgeDefinitionById('iron_plank')?.levels).toEqual({
      unit: 'seconds',
      thresholds: [120, 180, 300],
    });
    expect(badgeDefinitionById('long_way_round')?.levels).toEqual({
      unit: 'metres',
      thresholds: [10_000, 15_000, 21_000],
    });
  });
});

describe('BADGE_LIMITED_CATALOGUE', () => {
  it('names a month on every limited edition and keeps ids unique across the full catalogue', () => {
    expect(BADGE_LIMITED_CATALOGUE.length).toBeGreaterThan(0);
    for (const badge of BADGE_LIMITED_CATALOGUE) {
      expect(badge.kind).toBe('limited');
      expect(badge.month).toMatch(/^\d{4}-\d{2}$/);
      expect(badgeDefinitionSchema.parse(badge).id).toBe(badge.id);
    }

    const ids = BADGE_CATALOGUE.map((badge) => badge.id);
    expect(new Set(ids).size).toBe(ids.length);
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
