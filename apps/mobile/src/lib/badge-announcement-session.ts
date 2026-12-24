import type { BadgePendingEvent } from '@product/contract';

let queued: BadgePendingEvent[] = [];
let cursor = 0;
let isPreview = false;

export function queueBadgeAnnouncements(
  events: readonly BadgePendingEvent[],
  preview = false,
): void {
  queued = [...events];
  cursor = 0;
  isPreview = preview;
}

export function currentBadgeAnnouncement(): BadgePendingEvent | null {
  return queued[cursor] ?? null;
}

export function advanceBadgeAnnouncement(): BadgePendingEvent | null {
  cursor += 1;
  return queued[cursor] ?? null;
}

export function isBadgeAnnouncementPreview(): boolean {
  return isPreview;
}

export function clearBadgeAnnouncements(): void {
  queued = [];
  cursor = 0;
  isPreview = false;
}
