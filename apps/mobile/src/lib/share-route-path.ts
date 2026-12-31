/** A lat/lng pair for a share-card route silhouette (no timestamps). */
export type ShareRoutePoint = {
  latitude: number;
  longitude: number;
};

export type FittedShareRoute = {
  /** SVG path `d` in the given viewBox. */
  pathD: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  viewBoxWidth: number;
  viewBoxHeight: number;
};

const DEFAULT_MAX_POINTS = 100;

/** Cut from each end of a shared route, so it never shows a front door. */
const HIDDEN_END_METERS = 150;
/** Less than this left over is a dot, not a walk. */
const MIN_SHOWN_METERS = 100;
const METERS_PER_DEGREE = 111_320;

/**
 * Evenly keeps at most `maxPoints` samples so a long GPS stream still fits an
 * in-memory handoff and a sharp SVG export.
 */
export function downsampleRoutePoints(
  points: readonly ShareRoutePoint[],
  maxPoints: number = DEFAULT_MAX_POINTS,
): ShareRoutePoint[] {
  if (points.length <= maxPoints) {
    return points.map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));
  }

  if (maxPoints < 2) {
    const only = points[0];
    return only ? [{ latitude: only.latitude, longitude: only.longitude }] : [];
  }

  const lastIndex = points.length - 1;
  const selected: ShareRoutePoint[] = [];
  for (let slot = 0; slot < maxPoints; slot += 1) {
    const index = Math.round((slot * lastIndex) / (maxPoints - 1));
    const point = points[index];
    if (!point) {
      continue;
    }
    selected.push({ latitude: point.latitude, longitude: point.longitude });
  }

  return selected;
}

/** Short distances only, where the earth is flat enough. */
function metersBetween(from: ShareRoutePoint, to: ShareRoutePoint): number {
  const north = (to.latitude - from.latitude) * METERS_PER_DEGREE;
  const east =
    (to.longitude - from.longitude) * METERS_PER_DEGREE * Math.cos((from.latitude * Math.PI) / 180);
  return Math.hypot(north, east);
}

/**
 * The part of a walk that is safe to show other people. Anything within reach
 * of where it began or ended is dropped, however often the walk came back past
 * it. Empty when too little is left to be worth drawing.
 */
export function shareableRoute(points: readonly ShareRoutePoint[]): ShareRoutePoint[] {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) {
    return [];
  }

  const isPrivate = (point: ShareRoutePoint) =>
    metersBetween(first, point) < HIDDEN_END_METERS ||
    metersBetween(last, point) < HIDDEN_END_METERS;

  // The longest unbroken stretch, so a gap is never drawn as a straight line past home.
  let best: ShareRoutePoint[] = [];
  let bestMeters = 0;
  let run: ShareRoutePoint[] = [];
  let runMeters = 0;
  for (const point of points) {
    if (isPrivate(point)) {
      run = [];
      runMeters = 0;
      continue;
    }

    const previous = run[run.length - 1];
    runMeters += previous ? metersBetween(previous, point) : 0;
    run.push(point);
    if (runMeters > bestMeters) {
      best = [...run];
      bestMeters = runMeters;
    }
  }

  return bestMeters >= MIN_SHOWN_METERS ? best : [];
}

/**
 * Fits lat/lng into an SVG viewBox with padding. Returns null when there are
 * fewer than two distinct points.
 */
export function fitRouteToViewBox(
  points: readonly ShareRoutePoint[],
  viewBoxWidth: number,
  viewBoxHeight: number,
  padding: number,
): FittedShareRoute | null {
  if (points.length < 2 || viewBoxWidth <= 0 || viewBoxHeight <= 0) {
    return null;
  }

  let minLat = points[0]!.latitude;
  let maxLat = minLat;
  let minLng = points[0]!.longitude;
  let maxLng = minLng;

  for (const point of points) {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  }

  const latSpan = Math.max(maxLat - minLat, 1e-6);
  const lngSpan = Math.max(maxLng - minLng, 1e-6);
  const innerWidth = Math.max(viewBoxWidth - padding * 2, 1);
  const innerHeight = Math.max(viewBoxHeight - padding * 2, 1);
  const scale = Math.min(innerWidth / lngSpan, innerHeight / latSpan);
  const usedWidth = lngSpan * scale;
  const usedHeight = latSpan * scale;
  const offsetX = padding + (innerWidth - usedWidth) / 2;
  const offsetY = padding + (innerHeight - usedHeight) / 2;

  const projected = points.map((point) => ({
    x: offsetX + (point.longitude - minLng) * scale,
    y: offsetY + (maxLat - point.latitude) * scale,
  }));

  const start = projected[0];
  const end = projected[projected.length - 1];
  if (!start || !end) {
    return null;
  }

  if (start.x === end.x && start.y === end.y && projected.length === 2) {
    return null;
  }

  const pathD = projected
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');

  return {
    pathD,
    start,
    end,
    viewBoxWidth,
    viewBoxHeight,
  };
}
