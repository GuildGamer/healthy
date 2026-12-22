import { HANDOVER, HANDOVER_TRACK } from './handover-track';

export type HandoverPose = {
  x: number;
  y: number;
  size: number;
  rot: number;
  lift: number;
  front: boolean;
};

const LAST_TRACK_MS = HANDOVER_TRACK[HANDOVER_TRACK.length - 1]?.ms ?? 0;

/** Linear sample of the sticker flight. After the last row it rests on the card. */
export function sampleHandoverTrack(elapsedMs: number): HandoverPose {
  'worklet';

  if (elapsedMs >= LAST_TRACK_MS) {
    return {
      x: HANDOVER.rest.x,
      y: HANDOVER.rest.y,
      size: HANDOVER.rest.size,
      rot: HANDOVER.rest.rot,
      lift: 0,
      front: true,
    };
  }

  const first = HANDOVER_TRACK[0];
  if (!first || elapsedMs <= first.ms) {
    return first
      ? {
          x: first.x,
          y: first.y,
          size: first.size,
          rot: first.rot,
          lift: first.lift,
          front: first.front,
        }
      : {
          x: HANDOVER.rest.x,
          y: HANDOVER.rest.y,
          size: HANDOVER.rest.size,
          rot: HANDOVER.rest.rot,
          lift: 0,
          front: true,
        };
  }

  for (let index = 1; index < HANDOVER_TRACK.length; index += 1) {
    const next = HANDOVER_TRACK[index];
    const previous = HANDOVER_TRACK[index - 1];
    if (!next || !previous || elapsedMs > next.ms) {
      continue;
    }

    const span = next.ms - previous.ms;
    const t = span === 0 ? 1 : (elapsedMs - previous.ms) / span;
    return {
      x: previous.x + (next.x - previous.x) * t,
      y: previous.y + (next.y - previous.y) * t,
      size: previous.size + (next.size - previous.size) * t,
      rot: previous.rot + (next.rot - previous.rot) * t,
      lift: previous.lift + (next.lift - previous.lift) * t,
      front: next.front,
    };
  }

  return {
    x: HANDOVER.rest.x,
    y: HANDOVER.rest.y,
    size: HANDOVER.rest.size,
    rot: HANDOVER.rest.rot,
    lift: 0,
    front: true,
  };
}

export function handoverScale(screenWidth: number): number {
  return screenWidth / 360;
}
