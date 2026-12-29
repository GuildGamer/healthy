import body from './athlete-body.json';
import {
  add,
  dot,
  frame,
  type Frame,
  lean,
  length,
  type Mat3,
  mix,
  multiply,
  normalize,
  perpendicular,
  rotate,
  rotationBetween,
  subtract,
  turn,
  type Vec3,
} from './vector';

export const BONE_COUNT = body.boneCount;
/** Each bone is three rows of four: a rotation and an offset. */
export const FLOATS_PER_BONE = 12;
export const POSE_FLOATS = BONE_COUNT * FLOATS_PER_BONE;

const SPINE_BONES = 5;
const BONES_PER_SIDE = 9;
const FORWARD: Vec3 = [1, 0, 0];
const SIDEWAYS: Vec3 = [0, 0, 1];
/** A limb never locks fully straight, where its bend direction would be undefined. */
const MAX_REACH = 0.9985;

/**
 * Where the body is. x is forward, y up, z to the athlete's right, in metres.
 * Limb values are for the right side; the left mirrors them.
 */
export interface Pose {
  pelvis: readonly [x: number, y: number];
  /** Forward lean of pelvis, chest, neck and head, and how far the shoulders reach forward. */
  spine: readonly [pelvis: number, chest: number, neck: number, head: number, reach: number];
  wrist: Vec3;
  elbowPoints: Vec3;
  handPoints: Vec3;
  thumbSide: Vec3;
  ankle: Vec3;
  kneePoints: Vec3;
  footPoints: Vec3;
  toesPoint: Vec3;
}

type JointName = keyof typeof body.joints;

function joint(name: JointName): Vec3 {
  const [x = 0, y = 0, z = 0] = body.joints[name];
  return [x, y, z];
}

const REST = {
  pelvis: joint('pel'),
  abdomen: joint('ab'),
  chest: joint('ch'),
  neck: joint('neck'),
  head: joint('head'),
};

function restSide(mirror: 1 | -1, suffix: '0' | '1') {
  const at = (name: string) => joint(`${name}${suffix}` as JointName);
  const collar = at('clav');
  const shoulder = at('sh');
  const elbow = at('el');
  const wrist = at('wr');
  const hip = at('hip');
  const knee = at('knee');
  const ankle = at('ankle');
  const ball = at('ball');
  const elbowPoints = perpendicular(
    subtract(elbow, shoulder),
    normalize(subtract(wrist, shoulder)),
  );
  const thumbSide = subtract(at('idx'), at('pky'));

  return {
    mirror,
    collar,
    shoulder,
    elbow,
    wrist,
    hip,
    knee,
    ankle,
    ball,
    upperArm: length(subtract(elbow, shoulder)),
    forearm: length(subtract(wrist, elbow)),
    thigh: length(subtract(knee, hip)),
    shin: length(subtract(ankle, knee)),
    frames: {
      upperArm: frame(subtract(elbow, shoulder), elbowPoints),
      forearm: frame(subtract(wrist, elbow), elbowPoints),
      forearmTwist: frame(subtract(wrist, elbow), thumbSide),
      hand: frame(subtract(at('mid'), wrist), thumbSide),
      thigh: frame(subtract(knee, hip), FORWARD),
      shin: frame(subtract(ankle, knee), FORWARD),
      foot: frame(subtract(ball, ankle), SIDEWAYS),
      toes: frame(FORWARD, SIDEWAYS),
    },
  };
}

const SIDES = [restSide(-1, '0'), restSide(1, '1')] as const;

/** Bends a two-bone limb so its end lands on `target`, with the joint pointing towards `points`. */
function bend(start: Vec3, target: Vec3, upper: number, lower: number, points: Vec3) {
  const toTarget = subtract(target, start);
  const direction = normalize(toTarget);
  const reach = Math.min(length(toTarget), (upper + lower) * MAX_REACH);
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const outward = perpendicular(points, direction);
  return {
    middle: add(add(start, direction, along), outward, out),
    end: add(start, direction, reach),
    outward,
  };
}

/** Writes the pose into `out` as one transform per bone. */
export function solvePose(pose: Pose, out: Float32Array): void {
  function place(bone: number, rotation: Mat3, from: Vec3, to: Vec3): void {
    const moved = rotate(rotation, from);
    const at = bone * FLOATS_PER_BONE;
    out[at] = rotation[0];
    out[at + 1] = rotation[1];
    out[at + 2] = rotation[2];
    out[at + 3] = to[0] - moved[0];
    out[at + 4] = rotation[3];
    out[at + 5] = rotation[4];
    out[at + 6] = rotation[5];
    out[at + 7] = to[1] - moved[1];
    out[at + 8] = rotation[6];
    out[at + 9] = rotation[7];
    out[at + 10] = rotation[8];
    out[at + 11] = to[2] - moved[2];
  }
  const turned = (from: Frame, direction: Vec3, hint: Vec3) =>
    rotationBetween(from, frame(direction, hint));

  const [pelvisLean, chestLean, neckLean, headLean, reach] = pose.spine;
  const pelvisTurn = lean(pelvisLean);
  const abdomenTurn = lean(mix(pelvisLean, chestLean, 0.5));
  const chestTurn = lean(chestLean);
  const neckTurn = lean(neckLean);
  const pelvis: Vec3 = [pose.pelvis[0], pose.pelvis[1], 0];
  const abdomen = add(pelvis, rotate(pelvisTurn, subtract(REST.abdomen, REST.pelvis)));
  const chest = add(abdomen, rotate(abdomenTurn, subtract(REST.chest, REST.abdomen)));
  const neck = add(chest, rotate(chestTurn, subtract(REST.neck, REST.chest)));
  const head = add(neck, rotate(neckTurn, subtract(REST.head, REST.neck)));
  place(0, pelvisTurn, REST.pelvis, pelvis);
  place(1, abdomenTurn, REST.abdomen, abdomen);
  place(2, chestTurn, REST.chest, chest);
  place(3, neckTurn, REST.neck, neck);
  place(4, lean(headLean), REST.head, head);

  SIDES.forEach((side, sideIndex) => {
    const first = SPINE_BONES + sideIndex * BONES_PER_SIDE;
    const mirrored = (v: Vec3): Vec3 => [v[0], v[1], v[2] * side.mirror];

    const collar = add(chest, rotate(chestTurn, subtract(side.collar, REST.chest)));
    const shoulderTurn = multiply(chestTurn, turn(side.mirror * reach));
    const shoulder = add(collar, rotate(shoulderTurn, subtract(side.shoulder, side.collar)));
    const arm = bend(
      shoulder,
      mirrored(pose.wrist),
      side.upperArm,
      side.forearm,
      mirrored(pose.elbowPoints),
    );
    const thumbSide = mirrored(pose.thumbSide);
    const upperArm = subtract(arm.middle, shoulder);
    const forearm = subtract(arm.end, arm.middle);
    place(first, shoulderTurn, side.collar, collar);
    place(first + 1, turned(side.frames.upperArm, upperArm, arm.outward), side.shoulder, shoulder);
    place(first + 2, turned(side.frames.forearm, forearm, arm.outward), side.elbow, arm.middle);
    place(first + 3, turned(side.frames.forearmTwist, forearm, thumbSide), side.elbow, arm.middle);
    place(
      first + 4,
      turned(side.frames.hand, mirrored(pose.handPoints), thumbSide),
      side.wrist,
      arm.end,
    );

    const hip = add(pelvis, rotate(pelvisTurn, subtract(side.hip, REST.pelvis)));
    const leg = bend(
      hip,
      mirrored(pose.ankle),
      side.thigh,
      side.shin,
      mirrored(pose.kneePoints),
    );
    const footTurn = turned(side.frames.foot, mirrored(pose.footPoints), SIDEWAYS);
    const ball = add(leg.end, rotate(footTurn, subtract(side.ball, side.ankle)));
    place(first + 5, turned(side.frames.thigh, subtract(leg.middle, hip), leg.outward), side.hip, hip);
    place(
      first + 6,
      turned(side.frames.shin, subtract(leg.end, leg.middle), leg.outward),
      side.knee,
      leg.middle,
    );
    place(first + 7, footTurn, side.ankle, leg.end);
    place(first + 8, turned(side.frames.toes, mirrored(pose.toesPoint), SIDEWAYS), side.ball, ball);
  });
}

/** Hands held together in front of the chest, wherever the chest is. */
export function withHandsAtChest(pose: Pose): Pose {
  const [pelvisLean, chestLean] = pose.spine;
  const chestTurn = lean(chestLean);
  const abdomen = add(
    [pose.pelvis[0], pose.pelvis[1], 0],
    rotate(lean(pelvisLean), subtract(REST.abdomen, REST.pelvis)),
  );
  const chest = add(
    abdomen,
    rotate(lean(mix(pelvisLean, chestLean, 0.5)), subtract(REST.chest, REST.abdomen)),
  );
  return {
    ...pose,
    wrist: add(chest, rotate(chestTurn, [0.345, 0.225, 0.045])),
    elbowPoints: rotate(chestTurn, [0.15, -0.75, 0.6]),
    handPoints: rotate(chestTurn, [0.1, 1, -0.1]),
    thumbSide: rotate(chestTurn, [-1, 0.1, -0.15]),
  };
}

/** Degrees the knee is bent; 0 is a straight leg. */
export function kneeBend(pose: Pose): number {
  const side = SIDES[1];
  const hip = add(
    [pose.pelvis[0], pose.pelvis[1], 0],
    rotate(lean(pose.spine[0]), subtract(side.hip, REST.pelvis)),
  );
  const { middle, end } = bend(hip, pose.ankle, side.thigh, side.shin, pose.kneePoints);
  const cosine = dot(normalize(subtract(middle, hip)), normalize(subtract(end, middle)));
  return (Math.acos(Math.min(1, cosine)) * 180) / Math.PI;
}
