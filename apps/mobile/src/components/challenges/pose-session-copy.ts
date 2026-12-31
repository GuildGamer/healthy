export const POSE_TOO_CLOSE =
  'Too close. Step back so your head, arms, and legs all fit in the frame.';

export const POSE_MOVE_INTO_FRAME =
  'Move into frame. Head, torso, arms, and legs should all be visible.';

export const POSE_FLOOR_TOO_CLOSE =
  'Too close. Step back so your face, shoulders, and arms fit in the frame.';

export const POSE_FLOOR_MOVE_INTO_FRAME =
  'Move into frame. Face, shoulders, and torso should be visible.';

export const POSE_TARGET_BADGE = 'Target hit';

export const PRACTICE_SESSION_TITLE = 'Extra set';

/** QuickPose's plank orientation coach, rewritten for the banner. */
export const POSE_PLANK_FACE_CAMERA = 'Lie on your front and face the camera.';

const QUICKPOSE_PLANK_SIDE_ON = 'get on your front, side on';

function isFloorMetric(metric: string | undefined): boolean {
  return metric === 'plank' || metric === 'sit_ups';
}

/** Every camera workout is set up with the phone facing the person. */
export function poseCameraPlacement(
  metric: 'pushups' | 'squats' | 'plank' | 'jumping_jacks' | 'burpees' | 'sit_ups' | 'mountain_climbers' | 'lunges' | string,
): string {
  if (isFloorMetric(metric)) {
    return 'Prop the phone facing you so your face, shoulders, and arms fit.';
  }

  return 'Prop the phone facing you so your whole body fits.';
}

export type PoseSessionMode = 'challenge' | 'match' | 'practice';

/** Heading on the review card once counting stops. */
export function poseReviewTitle(input: {
  mode: PoseSessionMode;
  count: number;
  meetsTarget: boolean;
}): string {
  if (input.count === 0) {
    return 'No reps yet';
  }

  if (input.mode === 'match') {
    return 'Set ready';
  }

  if (input.mode === 'practice') {
    return 'Set recorded';
  }

  return input.meetsTarget ? 'Target reached' : 'Short of the target';
}

/**
 * Pill on the live counter once the required reps are in, so extra reps never
 * leave the user guessing whether the target already landed. Null while short.
 */
export function poseTargetBadge(input: { count: number; target: number }): string | null {
  if (input.target <= 0 || input.count < input.target) {
    return null;
  }

  const extra = input.count - input.target;

  return extra === 0 ? POSE_TARGET_BADGE : `${POSE_TARGET_BADGE} · +${extra}`;
}

const SHORT_BY_WORDS = [
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
];

/** "Two short. Take a breather, then go again." Not a failure, just the next attempt. */
export function poseShortLine(input: { count: number; target: number }): string {
  const shortBy = Math.max(input.target - input.count, 0);
  const word = SHORT_BY_WORDS[shortBy - 1] ?? String(shortBy);
  return `${word} short. Take a breather, then go again.`;
}

/**
 * Turns known QuickPose form lines into Beatset wording for the banner.
 * Plank no longer requests the SDK fitness feature; leftover side-on lines
 * still rewrite to facing-you copy.
 */
export function rewritePoseCoachPrompt(prompt: string): string {
  const normalized = prompt.trim().toLowerCase();
  if (normalized === QUICKPOSE_PLANK_SIDE_ON) {
    return POSE_PLANK_FACE_CAMERA;
  }

  if (normalized.includes('front') && normalized.includes('side')) {
    return POSE_PLANK_FACE_CAMERA;
  }

  return prompt;
}

/** Large on-camera prompt. Framing first, then QuickPose form copy. */
export function poseCoachBanner(input: {
  tooClose: boolean;
  coachPrompt: string | null;
  bodyInFrame: boolean;
  metric?: string;
}): string | null {
  const floor = isFloorMetric(input.metric);

  if (input.tooClose) {
    return floor ? POSE_FLOOR_TOO_CLOSE : POSE_TOO_CLOSE;
  }

  if (input.coachPrompt) {
    return rewritePoseCoachPrompt(input.coachPrompt);
  }

  if (!input.bodyInFrame) {
    return floor ? POSE_FLOOR_MOVE_INTO_FRAME : POSE_MOVE_INTO_FRAME;
  }

  return null;
}
