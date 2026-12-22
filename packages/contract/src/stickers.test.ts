import { describe, expect, it } from 'vitest';
import {
  STICKER_CATALOGUE,
  STICKER_LAUNCH_CATALOGUE,
  STICKER_LAUNCH_COUNT,
  STICKER_LIMITED_CATALOGUE,
  stickerDefinitionById,
  stickerDefinitionSchema,
  stickersDetailInputSchema,
  stickersMarkSeenInputSchema,
  stickersPinInputSchema,
} from './stickers.js';

describe('STICKER_LAUNCH_CATALOGUE', () => {
  it('holds the 30 launch stickers with unique ids', () => {
    expect(STICKER_LAUNCH_CATALOGUE).toHaveLength(STICKER_LAUNCH_COUNT);
    const ids = STICKER_LAUNCH_CATALOGUE.map((sticker) => sticker.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('parses every launch entry against the catalogue schema', () => {
    for (const sticker of STICKER_LAUNCH_CATALOGUE) {
      expect(stickerDefinitionSchema.parse(sticker).id).toBe(sticker.id);
    }
  });

  it('keeps hidden stickers in the hidden group and nowhere else', () => {
    for (const sticker of STICKER_LAUNCH_CATALOGUE) {
      expect(sticker.hidden).toBe(sticker.group === 'hidden');
    }
    expect(STICKER_LAUNCH_CATALOGUE.filter((sticker) => sticker.hidden)).toHaveLength(7);
  });

  it('gives every strength ladder bronze, silver and gold thresholds', () => {
    const ladders = STICKER_LAUNCH_CATALOGUE.filter((sticker) => sticker.group === 'strength');
    expect(ladders).toHaveLength(9);
    expect(stickerDefinitionById('pushup_power')?.levels).toEqual({
      unit: 'reps',
      thresholds: [25, 50, 100],
    });
    expect(stickerDefinitionById('iron_plank')?.levels).toEqual({
      unit: 'seconds',
      thresholds: [60, 120, 300],
    });
    expect(stickerDefinitionById('long_way_round')?.levels).toEqual({
      unit: 'metres',
      thresholds: [5_000, 10_000, 21_000],
    });
  });
});

describe('STICKER_LIMITED_CATALOGUE', () => {
  it('names a month on every limited edition and keeps ids unique across the full catalogue', () => {
    expect(STICKER_LIMITED_CATALOGUE.length).toBeGreaterThan(0);
    for (const sticker of STICKER_LIMITED_CATALOGUE) {
      expect(sticker.kind).toBe('limited');
      expect(sticker.month).toMatch(/^\d{4}-\d{2}$/);
      expect(stickerDefinitionSchema.parse(sticker).id).toBe(sticker.id);
    }

    const ids = STICKER_CATALOGUE.map((sticker) => sticker.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('sticker procedure inputs', () => {
  it('accepts a catalogue id on detail and pin, and a null pin to clear', () => {
    expect(stickersDetailInputSchema.parse({ id: 'pushup_power' }).id).toBe('pushup_power');
    expect(stickersPinInputSchema.parse({ stickerId: 'first_rep' }).stickerId).toBe('first_rep');
    expect(stickersPinInputSchema.parse({ stickerId: null }).stickerId).toBeNull();
  });

  it('refuses an empty seen list', () => {
    expect(stickersMarkSeenInputSchema.safeParse({ eventIds: [] }).success).toBe(false);
  });
});
