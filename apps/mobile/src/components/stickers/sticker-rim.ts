import type { StickerLevel, StickerRim } from './types';

export function rimForLevel(level: StickerLevel): StickerRim | null {
  if (level === 1) {
    return 'bronze';
  }

  if (level === 2) {
    return 'silver';
  }

  if (level === 3) {
    return 'gold';
  }

  return null;
}

/** Scale a sticker layer about the shape centre (50, 52). */
export function stickerInsetTransform(scale: number): string {
  return `translate(50 52) scale(${scale}) translate(-50 -52)`;
}
