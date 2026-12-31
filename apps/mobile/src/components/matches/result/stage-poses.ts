import type { MatchStanding } from '@product/client';
import { podiumHeights, type PodiumColor } from '@/components/podium';
import { NAV_HEIGHT, PODIUM_PLACES } from './constants';
import type { BlockPaint, StageColors } from './stage-colors';

/** Drawn on a 390 x 844 phone; every other screen scales from it. */
const DESIGN_WIDTH = 390;
const DESIGN_FLOOR = 756;
const DESIGN_TOP = 300;
const MAX_STAGE_WIDTH = 460;
const TITLE_ROOM = 192;
const FRONT_SCALE = 226 / 199;

export const FACE_BASE = 112;
export const NUMERAL_BASE = 82;
/** Name and score, between the face and the lid. */
export const LABEL_HEIGHT = 58;

export type StageFrame = {
  width: number;
  height: number;
  insetTop: number;
  insetBottom: number;
};

export type StageMetrics = {
  /** Blocks end here, just above the buttons. */
  floor: number;
  titleTop: number;
  scaleX: number;
  scaleY: number;
  /** Centres the stage on a wide screen. */
  offsetX: number;
  width: number;
};

export type StagePose = {
  x: number;
  width: number;
  /** Top edge of the block's lid. */
  top: number;
  lid: number;
  slantLeft: number;
  slantRight: number;
  face: number;
  numeral: number;
  paint: BlockPaint;
};

export type StagePerson = {
  standing: MatchStanding;
  podium: StagePose;
  place: StagePose;
  /** 1, 2 or 3 rise with the podium; the rest wait off screen. */
  podiumPlace: 1 | 2 | 3 | null;
  role: 'you' | 'ahead' | 'behind' | 'gone';
};

export function stageMetrics(frame: StageFrame, dockHeight: number): StageMetrics {
  const floor = frame.height - Math.max(frame.insetBottom, 16) - dockHeight - 12;
  const titleTop = frame.insetTop + 8 + NAV_HEIGHT + 16;
  const width = Math.min(frame.width, MAX_STAGE_WIDTH);
  const room = floor - (titleTop + TITLE_ROOM);
  return {
    floor,
    titleTop,
    width,
    offsetX: (frame.width - width) / 2,
    scaleX: width / DESIGN_WIDTH,
    scaleY: Math.min(Math.max(room / (DESIGN_FLOOR - DESIGN_TOP), 0.6), 1.12),
  };
}

type Slot = { x: number; width: number; slant: [number, number] };

const TRIO: readonly Slot[] = [
  { x: 132, width: 126, slant: [0.11, 0.11] },
  { x: 8, width: 122, slant: [0.16, 0] },
  { x: 260, width: 122, slant: [0, 0.16] },
];
const DUO: readonly Slot[] = [
  { x: 34, width: 160, slant: [0.12, 0] },
  { x: 196, width: 160, slant: [0, 0.12] },
];
const SOLO: readonly Slot[] = [{ x: 115, width: 160, slant: [0.11, 0.11] }];

function slotsFor(count: number): readonly Slot[] {
  return count === 1 ? SOLO : count === 2 ? DUO : TRIO;
}

/**
 * Where everyone stands on the podium, and where they end up once your block
 * takes the middle: the person ahead on your left, the one behind on your
 * right, everyone else gone past the edge on their own side.
 */
export function stagePeople({
  scored,
  metrics,
  podiumColors,
  colors,
}: {
  scored: readonly MatchStanding[];
  metrics: StageMetrics;
  podiumColors: readonly PodiumColor[];
  colors: StageColors;
}): StagePerson[] {
  const { scaleX, scaleY, floor, offsetX } = metrics;
  const faceScale = Math.min(scaleX, scaleY);
  const y = (design: number) => floor - (DESIGN_FLOOR - design) * scaleY;
  const youIndex = scored.findIndex((row) => row.isYou);
  const onPodium = scored.slice(0, PODIUM_PLACES);
  const slots = slotsFor(onPodium.length);
  const heights = podiumHeights(onPodium.map((row) => row.score));

  function pose(
    design: { x: number; width: number; top: number; lid: number; slant: [number, number] },
    face: number,
    numeral: number,
    paint: BlockPaint,
  ): StagePose {
    const width = design.width * scaleX;
    return {
      x: offsetX + design.x * scaleX,
      width,
      top: design.top,
      lid: design.lid * faceScale,
      slantLeft: width * design.slant[0],
      slantRight: width * design.slant[1],
      face: (face * faceScale) / FACE_BASE,
      numeral: numeral / NUMERAL_BASE,
      paint,
    };
  }

  function podiumPose(index: number): StagePose {
    const slot = slots[index];
    const color = podiumColors[index];
    if (slot && color) {
      const front = (heights[index] ?? 0) * FRONT_SCALE * scaleY;
      const isFirst = index === 0;
      return pose(
        { ...slot, top: floor - front - 28 * faceScale, lid: 26 },
        isFirst ? 88 : 60,
        isFirst ? 74 : 52,
        { front: color.front, lid: color.top, ink: color.ink },
      );
    }

    // Lower down the board, waiting past the right edge, each a step shorter.
    const step = index - PODIUM_PLACES;
    return pose(
      { x: 400 + step * 130, width: 122, top: y(650 + step * 40), lid: 26, slant: [0, 0.16] },
      60,
      52,
      index === youIndex ? colors.you : colors.behind,
    );
  }

  function placePose(index: number, from: StagePose): StagePose {
    const step = index - youIndex;
    if (step === 0) {
      return pose(
        { x: 97, width: 196, top: y(468), lid: 30, slant: [0.11, 0.11] },
        112,
        NUMERAL_BASE,
        colors.you,
      );
    }

    if (step === -1) {
      return pose({ x: 0, width: 95, top: y(416), lid: 22, slant: [0, 0] }, 56, 30, colors.ahead);
    }

    if (step === 1) {
      return pose(
        { x: 295, width: 95, top: y(574), lid: 22, slant: [0, 0] },
        56,
        30,
        colors.behind,
      );
    }

    // The rest leave together, still in podium order, each past their own edge.
    return {
      ...from,
      x: from.x + Math.sign(step) * (metrics.width + offsetX + 10),
      top: from.top + (step < 0 ? -170 : 60) * scaleY,
    };
  }

  return scored
    .map((standing, index): StagePerson | null => {
      const isNear = youIndex >= 0 && Math.abs(index - youIndex) <= 1;
      if (index >= PODIUM_PLACES && !isNear) {
        return null;
      }

      const podium = podiumPose(index);
      const step = index - youIndex;
      return {
        standing,
        podium,
        place: youIndex >= 0 ? placePose(index, podium) : podium,
        podiumPlace: index < PODIUM_PLACES ? ((index + 1) as 1 | 2 | 3) : null,
        role: !isNear ? 'gone' : step === 0 ? 'you' : step < 0 ? 'ahead' : 'behind',
      };
    })
    .filter((person): person is StagePerson => person !== null)
    .sort((left, right) => Number(left.role === 'you') - Number(right.role === 'you'));
}
