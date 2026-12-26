import {
  BADGE_PROGRESS_CAP,
  BADGE_PROGRESS_PERIMETER,
  BADGE_PROGRESS_RADIUS,
  BADGE_SPARKLE_TIP,
} from './badge-svg';

export type RimPoint = {
  x: number;
  y: number;
};

/** Share of the rim the next metal may cover. Never a full ring before the level is earned. */
export function drawnRimShare(ratio: number): number {
  if (ratio <= 0) {
    return 0;
  }

  return Math.min(ratio, BADGE_PROGRESS_CAP);
}

export function rimDash(share: number): { visible: number; gap: number } {
  const visible = drawnRimShare(share) * BADGE_PROGRESS_PERIMETER;
  return { visible, gap: BADGE_PROGRESS_PERIMETER - visible };
}

/** Where the next metal stops, clockwise from the top corner. */
export function rimPointAt(share: number): RimPoint {
  const distance = drawnRimShare(share) * BADGE_PROGRESS_PERIMETER;
  const corners = hexCorners(BADGE_PROGRESS_RADIUS);
  let remaining = distance;

  for (let index = 0; index < corners.length; index += 1) {
    const start = corners[index];
    const end = corners[(index + 1) % corners.length];
    if (!start || !end) {
      break;
    }

    if (remaining <= BADGE_PROGRESS_RADIUS) {
      const along = remaining / BADGE_PROGRESS_RADIUS;
      return {
        x: start.x + (end.x - start.x) * along,
        y: start.y + (end.y - start.y) * along,
      };
    }

    remaining -= BADGE_PROGRESS_RADIUS;
  }

  return corners[0] ?? { x: 50, y: 50 - BADGE_PROGRESS_RADIUS };
}

/** A four-point star, tip to tip `BADGE_SPARKLE_TIP`. */
export function sparklePath(centre: RimPoint): string {
  const tip = BADGE_SPARKLE_TIP;
  const waist = tip * 0.28;
  const { x, y } = centre;
  return [
    `M${fx(x)} ${fx(y - tip)}`,
    `L${fx(x + waist)} ${fx(y - waist)}`,
    `L${fx(x + tip)} ${fx(y)}`,
    `L${fx(x + waist)} ${fx(y + waist)}`,
    `L${fx(x)} ${fx(y + tip)}`,
    `L${fx(x - waist)} ${fx(y + waist)}`,
    `L${fx(x - tip)} ${fx(y)}`,
    `L${fx(x - waist)} ${fx(y - waist)}`,
    'Z',
  ].join('');
}

function hexCorners(radius: number, cx = 50, cy = 50): RimPoint[] {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = ((index * 60 - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  });
}

function fx(value: number): string {
  return value.toFixed(2);
}
