import type { BadgeGroup } from '@product/contract';
import { BADGE_ART_ID_TOKEN, BADGE_ART_SVG } from './badge-art.generated';
import type { BadgeLevel, BadgeState } from './types';

/**
 * The badge as SVG markup: one chunky hexagon for the whole set. A thick rim
 * with a lit top edge and a deep bottom edge, a glowing face in the group's
 * colour, the badge's illustration, and the number when there is one.
 * Ladders change the rim's metal: bronze, silver, gold. Drawn in a
 * 100 x 106 box (viewBox 0 -2 100 106); see the design system's Badge page.
 */

/** Width over height of the drawing. */
export const BADGE_ASPECT = 100 / 106;

export const BADGE_VIEW_BOX = '0 -2 100 106';

/** Extra margin on every side so the sticker's white edge stays inside the box. */
export const BADGE_STICKER_GROW = 9.3;

export const BADGE_STICKER_VIEW_BOX = `${-BADGE_STICKER_GROW} ${-2 - BADGE_STICKER_GROW} ${100 + BADGE_STICKER_GROW * 2} ${106 + BADGE_STICKER_GROW * 2}`;

export const BADGE_STICKER_ASPECT = (100 + BADGE_STICKER_GROW * 2) / (106 + BADGE_STICKER_GROW * 2);

/** Room around the sticker so the soft drop shadow is not clipped. */
export const BADGE_STICKER_SHADOW_PAD = 18;
export const BADGE_STICKER_SHADOW_TAIL = 14;

export const BADGE_STICKER_SHADOW_VIEW_BOX = `${-BADGE_STICKER_GROW - BADGE_STICKER_SHADOW_PAD} ${-2 - BADGE_STICKER_GROW - BADGE_STICKER_SHADOW_PAD} ${100 + (BADGE_STICKER_GROW + BADGE_STICKER_SHADOW_PAD) * 2} ${106 + (BADGE_STICKER_GROW + BADGE_STICKER_SHADOW_PAD) * 2 + BADGE_STICKER_SHADOW_TAIL}`;

const BADGE_STICKER_STROKE = 21;

/** Face colour for each group. */
export const BADGE_GROUP_FACE: Readonly<Record<BadgeGroup, string>> = {
  strength: '#8C6BFF',
  runs: '#FF9F1C',
  contests: '#2F7CF6',
  hidden: '#E5489B',
  limited: '#14B8A6',
};

/** A badge whose face breaks from its group's colour. */
const FACE_OVERRIDE: Readonly<Record<string, string>> = {
  long_way_round: '#22C55E',
};

/** Rim metals, light to deepest. */
export const METAL: Readonly<Record<1 | 2 | 3, readonly [string, string, string, string]>> = {
  1: ['#FFD0A6', '#D98A4B', '#9B5427', '#6E3716'],
  2: ['#FFFFFF', '#C9D1DC', '#8E99A8', '#5E6876'],
  3: ['#FFF0A8', '#FFC93C', '#E08A12', '#9C5A06'],
};

/** The most of the rim the next metal may cover before the level is earned. */
export const BADGE_PROGRESS_CAP = 0.97;

const LOCKED_RIM = ['#F1F4F7', '#D3D9E1', '#AEB6C2', '#8A93A0'] as const;
const LOCKED_FACE = ['#E3E7EC', '#C4CBD4'] as const;
const HIDDEN_RIM = ['#5A6378', '#4A5368', '#363D4E', '#262C3A'] as const;
const HIDDEN_FACE = ['#3A4256', '#2A3140'] as const;

/** Limited editions share one illustration until each month has its own. */
const LIMITED_FALLBACK_ART = 'december_100';

/** Newer badges wearing art already drawn. */
const ART_ALIAS: Readonly<Record<string, string>> = {
  long_game: 'summit',
  toughest_rival: 'giant_slayer',
};

const NUMBER_FONT = 'ArchivoBlack_400Regular';

export interface BadgeDrawing {
  id: string;
  group: BadgeGroup;
  state: BadgeState;
  level: BadgeLevel;
  /** Text on the number plate ("100", "5:00", "21K", "×3"). Empty for none. */
  number: string;
  /** Unique per instance, letters and digits only. */
  uid: string;
  /**
   * Die-cut white edge for share images. Other drawings stay unchanged.
   * Sticker badges never print a number, the ground ellipse, or the shine.
   */
  sticker?: boolean;
}

export function badgeArtFor(id: string, group: BadgeGroup): string | null {
  return (
    BADGE_ART_SVG[ART_ALIAS[id] ?? id] ??
    (group === 'limited' ? BADGE_ART_SVG[LIMITED_FALLBACK_ART] : null) ??
    null
  );
}

export function badgeSvg(drawing: BadgeDrawing): string {
  return wrapSvg(`${badgeRimMarkup(drawing)}${badgeFaceMarkup(drawing)}`, drawing.sticker === true);
}

/** Ground shadow, rim, highlight, and the lip around the face: all the metal. */
export function badgeRimSvg(drawing: BadgeDrawing): string {
  return wrapSvg(`${badgeRimMarkup(drawing)}${lipMarkup(drawing)}`);
}

/** Face and art, drawn above the next metal. */
export function badgeFaceSvg(drawing: BadgeDrawing): string {
  return wrapSvg(badgeFaceMarkup(drawing, { hasLip: false, hasPlate: false }));
}

/** The number alone, so light on the rim passes behind it. */
export function badgeNumberSvg(drawing: BadgeDrawing): string {
  return wrapSvg(plateMarkup(drawing));
}

/** The level the rim is turning into. */
export function nextMetalLevel(level: BadgeLevel): 1 | 2 | 3 {
  return level >= 2 ? 3 : level === 1 ? 2 : 1;
}

function wrapSvg(body: string, sticker = false): string {
  const viewBox = sticker ? BADGE_STICKER_VIEW_BOX : BADGE_VIEW_BOX;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`;
}

function badgeRimMarkup({ id, group, state, level, uid, sticker = false }: BadgeDrawing): string {
  const rim = rimStops(id, group, state, level);
  const earned = state === 'earned';
  const gradientId = `r${uid}`;
  const shadowId = `s${uid}`;
  const highlightId = `t${uid}`;
  const ground = sticker
    ? ''
    : `<radialGradient id="${shadowId}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#000" stop-opacity="0.3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
  const ellipse = sticker
    ? ''
    : `<ellipse cx="50" cy="100" rx="34" ry="4" fill="url(#${shadowId})"/>`;
  const edge = sticker ? stickerEdge() : '';

  return `<defs>
<linearGradient id="${gradientId}" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset="0.45" stop-color="${rim[1]}"/><stop offset="1" stop-color="${rim[2]}"/></linearGradient>
${ground}
<clipPath id="${highlightId}"><rect x="0" y="-4" width="100" height="40"/></clipPath>
</defs>
${ellipse}
${edge}
<polygon points="${hex(41, 50, 55)}" fill="${rim[3]}" stroke="${rim[3]}" stroke-width="10" stroke-linejoin="round"/>
<polygon points="${hex(41)}" fill="url(#${gradientId})" stroke="url(#${gradientId})" stroke-width="10" stroke-linejoin="round"/>
<g clip-path="url(#${highlightId})"><polygon points="${hex(45.5)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" opacity="${earned ? 0.35 : 0.5}"/></g>`;
}

/** The dark step between the rim and the face. */
function lipMarkup({ id, group, state, level }: BadgeDrawing): string {
  const lip = rimStops(id, group, state, level)[3];
  return `<polygon points="${hex(33)}" fill="${lip}" stroke="${lip}" stroke-width="7" stroke-linejoin="round" transform="translate(0 -1.4)"/>`;
}

function hasPlateNumber({ state, number, sticker = false }: BadgeDrawing): boolean {
  return !sticker && number.length > 0 && state !== 'hidden';
}

function plateMarkup(drawing: BadgeDrawing): string {
  if (!hasPlateNumber(drawing)) {
    return '';
  }

  const face = FACE_OVERRIDE[drawing.id] ?? BADGE_GROUP_FACE[drawing.group];
  const earned = drawing.state === 'earned';
  return numberPlate(
    drawing.number,
    earned ? '#FFFFFF' : '#F6F8FA',
    earned ? darken(face, 0.42) : '#8A93A0',
  );
}

function badgeFaceMarkup(
  drawing: BadgeDrawing,
  { hasLip, hasPlate }: { hasLip: boolean; hasPlate: boolean } = { hasLip: true, hasPlate: true },
): string {
  const { id, group, state, uid } = drawing;
  const face = FACE_OVERRIDE[id] ?? BADGE_GROUP_FACE[group];
  const earned = state === 'earned';
  const hidden = state === 'hidden';
  const faceStops = hidden
    ? HIDDEN_FACE
    : earned
      ? [lighten(face, 0.62), darken(face, 0.8)]
      : LOCKED_FACE;
  const hasNumber = hasPlateNumber(drawing);
  const faceId = `f${uid}`;
  const clipId = `c${uid}`;
  const art = hidden ? hiddenMark() : artLayer(id, group, uid, earned);
  const plate = hasPlate ? plateMarkup(drawing) : '';
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 0.5) / 12) * Math.PI * 2;
    return `<path d="M50 44L${fx(50 + 70 * Math.cos(a0))} ${fx(44 + 70 * Math.sin(a0))}L${fx(50 + 70 * Math.cos(a1))} ${fx(44 + 70 * Math.sin(a1))}Z" fill="#fff"/>`;
  }).join('');

  return `<defs>
<radialGradient id="${faceId}" cx="0.5" cy="0.38" r="0.7"><stop offset="0" stop-color="${faceStops[0]}"/><stop offset="1" stop-color="${faceStops[1]}"/></radialGradient>
<clipPath id="${clipId}"><polygon points="${hex(33)}"/></clipPath>
</defs>
${hasLip ? lipMarkup(drawing) : ''}
<polygon points="${hex(33)}" fill="url(#${faceId})" stroke="url(#${faceId})" stroke-width="6" stroke-linejoin="round"/>
<g clip-path="url(#${clipId})" opacity="${earned ? 0.07 : 0.05}">${rays}</g>
<g clip-path="url(#${clipId})"><polygon points="${hex(33)}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round" opacity="0.18" transform="translate(0 1.2)"/></g>
<g transform="translate(50 ${hasNumber ? 42.5 : 49}) scale(${hasNumber ? 0.86 : 0.93}) translate(-50 -50)">${art}</g>
${plate}`;
}

function rimStops(
  id: string,
  group: BadgeGroup,
  state: BadgeState,
  level: BadgeLevel,
): readonly [string, string, string, string] {
  if (state === 'hidden') {
    return HIDDEN_RIM;
  }

  if (state !== 'earned') {
    return LOCKED_RIM;
  }

  if (level > 0) {
    return METAL[level as 1 | 2 | 3];
  }

  const face = FACE_OVERRIDE[id] ?? BADGE_GROUP_FACE[group];
  return [lighten(face, 0.5), face, darken(face, 0.72), darken(face, 0.5)];
}

/** White die-cut outline with the soft shadow the share pictures use. */
export function badgeStickerSilhouetteSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BADGE_STICKER_SHADOW_VIEW_BOX}"><defs><filter id="badge-sticker-shadow" x="-60%" y="-50%" width="220%" height="240%"><feDropShadow dx="0" dy="7" stdDeviation="6.5" flood-color="#000000" flood-opacity="0.28"/></filter></defs><g filter="url(#badge-sticker-shadow)">${stickerEdge()}</g></svg>`;
}

function stickerEdge(): string {
  return `<polygon points="${hex(41, 50, 55)}" fill="#fff" stroke="#fff" stroke-width="${BADGE_STICKER_STROKE}" stroke-linejoin="round"/><polygon points="${hex(41)}" fill="#fff" stroke="#fff" stroke-width="${BADGE_STICKER_STROKE}" stroke-linejoin="round"/>`;
}

/** The face's outline, for clipping the shine. */
export function badgeFacePath(): string {
  return `M${hex(33).split(' ').join('L')}Z`;
}

function artLayer(id: string, group: BadgeGroup, uid: string, earned: boolean): string {
  const raw = badgeArtFor(id, group);
  if (!raw) {
    return '';
  }
  const art = raw.split(BADGE_ART_ID_TOKEN).join(`a${uid}`);
  return earned ? art : `<g opacity="0.75">${greyed(art)}</g>`;
}

function hiddenMark(): string {
  return `<text x="50" y="62" text-anchor="middle" font-family="${NUMBER_FONT}" font-size="34" fill="#7A849A">?</text>`;
}

function numberPlate(text: string, fill: string, ink: string): string {
  const size = text.length > 3 ? 17 : 20;
  const common = `x="50" y="94" text-anchor="middle" font-family="${NUMBER_FONT}" font-size="${size}" letter-spacing="-0.6"`;
  const safe = escapeXml(text);
  return `<text ${common} fill="${ink}" stroke="${ink}" stroke-width="6" stroke-linejoin="round">${safe}</text><text ${common} fill="${fill}">${safe}</text>`;
}

/** Every colour turned to a light grey, like the embossed locked badge. */
function greyed(svg: string): string {
  return svg.replace(/#([0-9a-fA-F]{6})\b/g, (_, hexValue: string) => {
    const red = parseInt(hexValue.slice(0, 2), 16);
    const green = parseInt(hexValue.slice(2, 4), 16);
    const blue = parseInt(hexValue.slice(4, 6), 16);
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const grey = clamp((luminance * 1.25 - 128) * 0.55 + 128);
    const channel = Math.round(grey).toString(16).padStart(2, '0');
    return `#${channel}${channel}${channel}`;
  });
}

function hex(radius: number, cx = 50, cy = 50): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = ((i * 60 - 90) * Math.PI) / 180;
    return `${fx(cx + radius * Math.cos(angle))},${fx(cy + radius * Math.sin(angle))}`;
  }).join(' ');
}

function fx(value: number): string {
  return value.toFixed(2);
}

function mix(a: string, b: string, t: number): string {
  const channel = (i: number) =>
    Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

function darken(color: string, t: number): string {
  return mix(color, '#000000', t);
}

function lighten(color: string, t: number): string {
  return mix(color, '#ffffff', t);
}

function clamp(value: number): number {
  return Math.min(255, Math.max(0, value));
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
