import type { StickerPendingEvent } from '@product/contract';

let queued: StickerPendingEvent[] = [];
let cursor = 0;
let isPreview = false;

export function queueStickerAnnouncements(
  events: readonly StickerPendingEvent[],
  preview = false,
): void {
  queued = [...events];
  cursor = 0;
  isPreview = preview;
}

export function currentStickerAnnouncement(): StickerPendingEvent | null {
  return queued[cursor] ?? null;
}

export function advanceStickerAnnouncement(): StickerPendingEvent | null {
  cursor += 1;
  return queued[cursor] ?? null;
}

export function isStickerAnnouncementPreview(): boolean {
  return isPreview;
}

export function clearStickerAnnouncements(): void {
  queued = [];
  cursor = 0;
  isPreview = false;
}
