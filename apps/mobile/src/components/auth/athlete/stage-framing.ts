export interface StageSize {
  /** Points. */
  width: number;
  height: number;
  /** Space at the top kept clear for the wordmark. */
  headroom: number;
}

interface Fade {
  /** Points from the top of the stage: fully visible here, gone at `end`. */
  start: number;
  end: number;
}

export interface StageFraming {
  /** 1 on the phone the scene was composed on; smaller where there is less room. */
  scale: number;
  /** Where the camera's target sits, in points from the top. */
  focusY: number;
  topFade: Fade;
  dustFade: Fade;
  floorFade: Fade;
}

/** The composition was made in a space this wide and, under the wordmark, this tall. */
const COMPOSED_WIDTH = 390;
const COMPOSED_HEIGHT = 470;
const COMPOSED_FOCUS = 253;

/** Fits the whole set, from the push-up to the top of the jump, between wordmark and buttons. */
export function frameStage({ width, height, headroom }: StageSize): StageFraming {
  const room = Math.max(1, height - headroom);
  const scale = Math.min(width / COMPOSED_WIDTH, room / COMPOSED_HEIGHT);
  return {
    scale,
    focusY: headroom + (COMPOSED_FOCUS / COMPOSED_HEIGHT) * room,
    topFade: { start: headroom + 58 * scale, end: headroom + 10 * scale },
    dustFade: { start: height - 48 * scale, end: height },
    floorFade: { start: height - 70 * scale, end: height },
  };
}
