import { BADGE_PROGRESS_CAP } from './badge-svg';

export type RimPoint = {
  x: number;
  y: number;
};

/** An outline point with its angle from the centre: degrees, clockwise from the top. */
type OutlinePoint = RimPoint & { angle: number };

const CENTRE = 50;
const CORNER_STEP_DEG = 10;

/** Everything the next metal replaces, as closed outlines around the badge's centre. */
export const RIM_OUTLINE = roundedHexagon({ radius: 41, corner: 5, cy: 50 });
export const RIM_EDGE_OUTLINE = roundedHexagon({ radius: 41, corner: 5, cy: 55 });
export const RIM_LIP_OUTLINE = roundedHexagon({ radius: 33, corner: 3.5, cy: 48.6 });
const RIM_HIGHLIGHT_OUTLINE = roundedHexagon({ radius: 45.5, corner: 0, cy: 50 });
const RIM_MIDLINE = roundedHexagon({ radius: 41, corner: 0, cy: 50 });

/** The lit top edge ends where it meets y = 36, the same on both sides. */
const HIGHLIGHT_END_DEG = 70.4;
/** The flash sits just outside the middle of the rim, clear of the art. */
const FLASH_OFFSET = 3.5;

/** Share of the rim the next metal may cover. Never a full ring before the level is earned. */
export function drawnRimShare(ratio: number): number {
  if (ratio <= 0) {
    return 0;
  }

  return Math.min(ratio, BADGE_PROGRESS_CAP);
}

/** The angle where the next metal stops, clockwise from the top corner. */
export function rimAngle(ratio: number): number {
  return drawnRimShare(ratio) * 360;
}

/** Where a ray from the centre crosses the outline. */
function outlinePointAt(outline: readonly OutlinePoint[], angle: number): RimPoint {
  'worklet';

  let index = 0;
  while (index < outline.length - 2 && (outline[index + 1]?.angle ?? 360) < angle) {
    index += 1;
  }

  const a = outline[index];
  const b = outline[index + 1];
  if (!a || !b) {
    return { x: CENTRE, y: CENTRE };
  }

  const radians = (angle * Math.PI) / 180;
  const rayX = Math.sin(radians);
  const rayY = -Math.cos(radians);
  const sideX = b.x - a.x;
  const sideY = b.y - a.y;
  const cross = rayX * sideY - rayY * sideX;
  if (Math.abs(cross) < 1e-9) {
    return { x: a.x, y: a.y };
  }

  const reach = ((a.x - CENTRE) * sideY - (a.y - CENTRE) * sideX) / cross;
  return { x: CENTRE + rayX * reach, y: CENTRE + rayY * reach };
}

function outlineBetween(outline: readonly OutlinePoint[], from: number, to: number): string {
  'worklet';

  const start = outlinePointAt(outline, from);
  const end = outlinePointAt(outline, to);
  let path = `${start.x.toFixed(2)} ${start.y.toFixed(2)}`;
  for (const point of outline) {
    if (point.angle > from && point.angle < to) {
      path += `L${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    }
  }
  return `${path}L${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * A slice of an outline, cut from the centre like a pie. The face covers the
 * middle, so only the rim shows, and the cut is square to the rim everywhere.
 */
export function rimSlicePath(outline: readonly OutlinePoint[], from: number, to: number): string {
  'worklet';

  if (to <= from) {
    return `M${CENTRE} ${CENTRE}Z`;
  }

  return `M${CENTRE} ${CENTRE}L${outlineBetween(outline, from, to)}Z`;
}

/** The lit top edge over the new metal, drawn as far as the metal has run. */
export function rimHighlightPath(angle: number): string {
  'worklet';

  const right = Math.min(angle, HIGHLIGHT_END_DEG);
  const leftFrom = 360 - HIGHLIGHT_END_DEG;
  const start =
    right > 0 ? `M${outlineBetween(RIM_HIGHLIGHT_OUTLINE, 0, right)}` : `M${CENTRE} ${CENTRE}`;
  return angle > leftFrom
    ? `${start}M${outlineBetween(RIM_HIGHLIGHT_OUTLINE, leftFrom, angle)}`
    : start;
}

/** Where the flash goes off when the metal stops. */
export function rimFlashPoint(angle: number): RimPoint {
  const point = outlinePointAt(RIM_MIDLINE, angle);
  const radians = (angle * Math.PI) / 180;
  return {
    x: point.x + FLASH_OFFSET * Math.sin(radians),
    y: point.y - FLASH_OFFSET * Math.cos(radians),
  };
}

/** A pointy-top hexagon with round corners, starting and ending at the top. */
function roundedHexagon({
  radius,
  corner,
  cy,
}: {
  radius: number;
  corner: number;
  cy: number;
}): readonly OutlinePoint[] {
  const points: OutlinePoint[] = [];

  function add(x: number, y: number, isClosing: boolean) {
    const degrees = (Math.atan2(x - CENTRE, CENTRE - y) * 180) / Math.PI;
    const angle = isClosing ? 360 : (Math.round(degrees * 1e6) / 1e6 + 360) % 360;
    points.push({ x, y, angle });
  }

  for (let vertex = 0; vertex <= 6; vertex += 1) {
    const middle = vertex * 60;
    const vertexX = CENTRE + radius * Math.sin((middle * Math.PI) / 180);
    const vertexY = cy - radius * Math.cos((middle * Math.PI) / 180);
    // The top corner is split in two, so the outline starts at the very top.
    const from = vertex === 0 ? 0 : -30;
    const to = vertex === 6 ? 0 : 30;

    if (corner === 0) {
      add(vertexX, vertexY, vertex === 6);
      continue;
    }

    for (let turn = from; turn <= to; turn += CORNER_STEP_DEG) {
      const normal = ((middle + turn) * Math.PI) / 180;
      add(
        vertexX + corner * Math.sin(normal),
        vertexY - corner * Math.cos(normal),
        vertex === 6 && turn === to,
      );
    }
  }

  return points;
}
