import { POSITION_UNITS_PER_METRE } from './body-mesh';
import { BONE_COUNT } from './skeleton';
import { THREAD_SAMPLES } from './threads';

const POSITION_SCALE = (32_767 / POSITION_UNITS_PER_METRE).toFixed(7);

/** uTarget: what the camera looks at. uView: turn, tilt, distance. uLens: x and y scale, y shift, pixels per metre. */
const CAMERA = `
uniform vec3 uTarget;
uniform vec3 uView;
uniform vec4 uLens;
vec3 toEye(vec3 p) {
  p -= uTarget;
  float ct = cos(uView.x), st = sin(uView.x), cp = cos(uView.y), sp = sin(uView.y);
  vec3 a = vec3(p.x * ct - p.z * st, p.y, p.x * st + p.z * ct);
  return vec3(a.x, a.y * cp - a.z * sp, a.y * sp + a.z * cp);
}
vec4 toScreen(vec3 eye) {
  float w = uView.z - eye.z;
  return vec4(eye.x * uLens.x, eye.y * uLens.y + uLens.z * w, ((w - 0.4) / 39.6 * 2.0 - 1.0) * w, w);
}`;

const SKIN = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aBone;
attribute vec4 aWeight;
uniform vec4 uBones[${BONE_COUNT * 3}];
void follow(float bone, float weight, vec4 p, inout vec3 position, inout vec3 normal) {
  int row = int(bone * 3.0 + 0.5);
  vec4 a = uBones[row], b = uBones[row + 1], c = uBones[row + 2];
  position += weight * vec3(dot(a, p), dot(b, p), dot(c, p));
  normal += weight * vec3(dot(a.xyz, aNormal), dot(b.xyz, aNormal), dot(c.xyz, aNormal));
}
void skin(out vec3 position, out vec3 normal) {
  position = vec3(0.0);
  normal = vec3(0.0);
  vec4 p = vec4(aPosition * ${POSITION_SCALE}, 1.0);
  follow(aBone.x, aWeight.x, p, position, normal);
  follow(aBone.y, aWeight.y, p, position, normal);
  follow(aBone.z, aWeight.z, p, position, normal);
  follow(aBone.w, aWeight.w, p, position, normal);
  normal = normalize(normal);
}`;

/** uDust: how far gone, drift seconds, height of the top of him. Head goes first, feet last. */
const DUST = `
uniform vec3 uDust;
float looseness(float height, float seed) {
  float hold = clamp((uDust.z - height) / 1.9, 0.0, 1.0) * 0.42 + seed * 0.20;
  return smoothstep(0.0, 1.0, clamp(uDust.x * 1.62 - hold, 0.0, 1.0));
}`;

/** Soft-edged round points, smooth on phones without multisampling too. */
const ROUND_POINT = `
float roundPoint(float diameter) {
  float r = length(gl_PointCoord - 0.5) * (diameter + 1.5);
  return clamp(diameter * 0.5 - r + 0.5, 0.0, 1.0);
}`;

export const FIGURE_VERTEX = `precision highp float;
${CAMERA}${SKIN}${DUST}
attribute float aSeed;
uniform vec3 uShade;
uniform vec3 uLight;
uniform vec3 uAccent;
/** Opacity, line thickness in metres, opacity of unlit lines. */
uniform vec3 uInk;
varying vec4 vColor;
varying float vDiameter;
varying float vLoose;
void main() {
  vec3 position, normal;
  skin(position, normal);
  float loose = looseness(position.y, aSeed);
  vLoose = loose;
  if (loose > 0.0) {
    float reach = fract(aSeed * 57.31), lift = fract(aSeed * 91.7);
    vec3 q = position * 2.3 + vec3(0.0, -uDust.y * 0.30, 0.0);
    vec3 flow = vec3(
      sin(q.y * 1.7 + q.z * 2.1 + aSeed * 1.9),
      0.50 + 0.62 * sin(q.x * 1.9 + aSeed * 4.2 + uDust.y * 0.35),
      cos(q.x * 2.2 + q.y * 1.3 + aSeed * 2.6));
    position += (flow * (0.16 + 0.20 * reach) + normal * 0.05 * lift) * loose * loose * 1.75;
    position.y = max(position.y, 0.012 + 0.03 * lift);
  }
  position += normal * 0.004;
  vec3 n = normalize(toEye(normal + uTarget));
  gl_Position = toScreen(toEye(position));

  float key = max(dot(n, normalize(vec3(-0.42, 0.70, 0.58))), 0.0);
  float fill = max(dot(n, normalize(vec3(0.85, 0.05, 0.45))), 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 2.4);
  float light = clamp(0.07 + 0.95 * pow(key, 1.2) + 0.34 * fill + 0.50 * rim * (0.3 + 0.7 * key), 0.0, 1.0);
  light = mix(light, 0.35 + 0.6 * fract(aSeed * 33.7), loose);
  vec3 color = mix(mix(uShade, uLight, light), uAccent, loose * step(0.62, fract(aSeed * 17.13)));
  float alpha = mix(smoothstep(-0.02, 0.25, n.z), 0.85, loose) * mix(uInk.z, 1.0, light) * uInk.x;

  float diameter = uLens.w * uInk.y * mix(0.62, 1.0, light) * mix(1.0, 1.5, loose) / gl_Position.w;
  vDiameter = max(diameter, 1.5);
  gl_PointSize = vDiameter + 1.5;
  vColor = vec4(color, alpha * min(1.0, diameter / vDiameter));
}`;

export const FIGURE_FRAGMENT = `precision highp float;
/** Pixel rows, from the bottom: dust fades out before the buttons and before the logo. */
uniform vec4 uDustEdges;
varying vec4 vColor;
varying float vDiameter;
varying float vLoose;
${ROUND_POINT}
void main() {
  float alpha = vColor.a * roundPoint(vDiameter);
  float inside = smoothstep(uDustEdges.x, uDustEdges.y, gl_FragCoord.y)
    * (1.0 - smoothstep(uDustEdges.z, uDustEdges.w, gl_FragCoord.y));
  alpha *= mix(1.0, inside, smoothstep(0.0, 0.3, vLoose));
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(vColor.rgb * alpha, alpha);
}`;

export const MASK_VERTEX = `precision highp float;
${CAMERA}${SKIN}${DUST}
varying float vLoose;
void main() {
  vec3 position, normal;
  skin(position, normal);
  vLoose = looseness(position.y, 0.0);
  gl_Position = toScreen(toEye(position - normal * 0.004));
}`;

/** Where he has turned to dust there is no body left to hide anything. */
export const MASK_FRAGMENT = `precision highp float;
varying float vLoose;
void main() {
  if (vLoose > 0.004) discard;
  gl_FragColor = vec4(0.0);
}`;

export const THREAD_VERTEX = `precision highp float;
${CAMERA}
/** Where the point was, and how brightly its speed lights it. */
attribute vec4 aSample;
attribute float aSlot;
/** Newest slot, slot count, and how long ago the newest was taken, in samples. */
uniform vec3 uRing;
varying float vAlpha;
void main() {
  float samplesAgo = mod(uRing.x - aSlot + uRing.y + 0.25, uRing.y) - 0.25 + uRing.z;
  float age = clamp(samplesAgo / ${THREAD_SAMPLES.toFixed(1)}, 0.0, 1.0);
  vAlpha = aSample.w * pow(1.0 - age, 1.2);
  gl_Position = toScreen(toEye(aSample.xyz));
}`;

export const THREAD_FRAGMENT = `precision highp float;
uniform vec4 uColor;
uniform vec2 uTopEdge;
varying float vAlpha;
void main() {
  float alpha = vAlpha * uColor.a * (1.0 - smoothstep(uTopEdge.x, uTopEdge.y, gl_FragCoord.y));
  gl_FragColor = vec4(uColor.rgb * alpha, alpha);
}`;

export const FLOOR_VERTEX = `precision highp float;
${CAMERA}
attribute vec2 aSpot;
/** Each impact: where, seconds since, how hard. */
uniform vec3 uImpacts[4];
uniform vec3 uRest;
uniform vec3 uAccent;
varying vec4 vColor;
varying float vDiameter;
void main() {
  float ring = 0.0;
  for (int i = 0; i < 4; i++) {
    float since = uImpacts[i].y, strength = uImpacts[i].z;
    if (since > 0.0) {
      float radius = since * (1.6 + strength * 0.9);
      float offset = (length(aSpot - vec2(uImpacts[i].x, 0.0)) - radius) / (0.07 + 0.10 * since);
      float remaining = max(0.0, 1.0 - since / (1.1 + strength * 0.7));
      ring += exp(-offset * offset) * remaining * remaining * strength;
    }
  }
  float fromCentre = length(aSpot - vec2(uTarget.x, 0.0));
  gl_Position = toScreen(toEye(vec3(aSpot.x, ring * 0.07, aSpot.y)));
  float near = 1.0 - smoothstep(0.2, 2.6, fromCentre);
  float diameter = uLens.w * (0.0052 + 0.0085 * min(ring, 1.3)) / gl_Position.w;
  vDiameter = max(diameter, 1.4);
  gl_PointSize = vDiameter + 1.5;
  float alpha = (0.42 * near + min(1.0, ring * 1.25)) * min(1.0, diameter / vDiameter)
    * (1.0 - smoothstep(3.0, 5.0, fromCentre));
  vColor = vec4(mix(uRest, uAccent, clamp(ring * 1.6, 0.0, 1.0)), alpha);
}`;

export const FLOOR_FRAGMENT = `precision highp float;
uniform vec2 uBottomEdge;
varying vec4 vColor;
varying float vDiameter;
${ROUND_POINT}
void main() {
  float alpha = vColor.a * roundPoint(vDiameter) * smoothstep(uBottomEdge.x, uBottomEdge.y, gl_FragCoord.y);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(vColor.rgb * alpha, alpha);
}`;
