export type Vec3 = readonly [x: number, y: number, z: number];
/** Row-major 3 x 3. */
export type Mat3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];
/** Three perpendicular directions: along a bone, a hint across it, and the third. */
export type Frame = readonly [along: Vec3, across: Vec3, third: Vec3];

export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Quintic ease: still at both ends, so nothing starts or stops with a jerk. */
export function smootherstep(value: number): number {
  const x = clamp(value, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export const add = (a: Vec3, b: Vec3, scale = 1): Vec3 => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];
export const subtract = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: Vec3) => Math.sqrt(dot(a, a));

export function normalize(a: Vec3): Vec3 {
  const size = length(a) || 1e-9;
  return [a[0] / size, a[1] / size, a[2] / size];
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** The part of `a` that is at right angles to the unit vector `axis`, as a unit vector. */
export const perpendicular = (a: Vec3, axis: Vec3): Vec3 =>
  normalize(add(a, axis, -dot(a, axis)));

export function frame(direction: Vec3, hint: Vec3): Frame {
  const along = normalize(direction);
  const across = perpendicular(hint, along);
  return [along, across, cross(along, across)];
}

/** The rotation that carries one frame onto another. */
export function rotationBetween([a0, a1, a2]: Frame, [b0, b1, b2]: Frame): Mat3 {
  return [
    b0[0] * a0[0] + b1[0] * a1[0] + b2[0] * a2[0],
    b0[0] * a0[1] + b1[0] * a1[1] + b2[0] * a2[1],
    b0[0] * a0[2] + b1[0] * a1[2] + b2[0] * a2[2],
    b0[1] * a0[0] + b1[1] * a1[0] + b2[1] * a2[0],
    b0[1] * a0[1] + b1[1] * a1[1] + b2[1] * a2[1],
    b0[1] * a0[2] + b1[1] * a1[2] + b2[1] * a2[2],
    b0[2] * a0[0] + b1[2] * a1[0] + b2[2] * a2[0],
    b0[2] * a0[1] + b1[2] * a1[1] + b2[2] * a2[1],
    b0[2] * a0[2] + b1[2] * a1[2] + b2[2] * a2[2],
  ];
}

export const rotate = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

export const multiply = (a: Mat3, b: Mat3): Mat3 => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
  a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
  a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
  a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
  a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
  a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
  a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
];

/** Tips the body forward, about the axis that runs from side to side. */
export function lean(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, s, 0, -s, c, 0, 0, 0, 1];
}

export function turn(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}
