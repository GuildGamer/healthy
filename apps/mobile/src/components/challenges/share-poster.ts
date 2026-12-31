import { compactValue } from '@/lib/compact-count';
import { DECK_KIND_GLYPH, type DeckCardKind } from '@/components/deck';
import type { SharePoster } from './types/share-poster';

const DECK_KINDS = Object.keys(DECK_KIND_GLYPH) as DeckCardKind[];

function isSharePosterKind(value: string | undefined): value is DeckCardKind {
  return DECK_KINDS.some((kind) => kind === value);
}

/** Route params for the share screen; all strings, as a URL carries them. */
export function sharePosterParams(poster: SharePoster): Record<string, string> {
  return {
    kind: poster.kind,
    label: poster.label,
    value: poster.value,
    unit: poster.unit,
    ...(poster.when ? { when: poster.when } : {}),
  };
}

/** Optional line for the gym selfie (e.g. "4 days running"). */
export function shareRunLineParams(runLine: string | null | undefined): Record<string, string> {
  if (!runLine) {
    return {};
  }
  return { runLine };
}

/** Reads the poster back from the route, or null when a link arrives without one. */
export function parseSharePoster(
  params: Partial<Record<keyof SharePoster, string>>,
): SharePoster | null {
  const { kind, label, value, unit } = params;
  if (!isSharePosterKind(kind) || !label || !value || !unit) {
    return null;
  }

  const when = keptWhen(params.when);
  return {
    kind,
    label,
    value,
    unit,
    ...(when ? { when } : {}),
  };
}

function keptWhen(value: string | undefined): string | undefined {
  if (!value || Number.isNaN(Date.parse(value))) {
    return undefined;
  }

  return value;
}

/** The day a stored finish belongs to, or now when the poster was just earned. */
export function posterWhen(poster: SharePoster): Date {
  if (!poster.when) {
    return new Date();
  }

  const parsed = Date.parse(poster.when);
  return Number.isNaN(parsed) ? new Date() : new Date(parsed);
}

/** A sentence for the share sheet when the image cannot be made. Never a reading. */
export function posterShareText(poster: SharePoster): string {
  if (poster.value === 'Logged' || poster.value === 'Done') {
    return `${poster.value} · ${poster.label} · ${poster.unit}`;
  }

  return `${compactValue(poster.value)} ${poster.unit}`;
}

/**
 * "7 days running" under a finish card. Hidden until day two — a first finish
 * has no run yet — and never the account-wide streak. Callers pass the days
 * this one activity was finished in a row.
 */
export function posterRunLine(runDays: number): string | null {
  if (runDays < 2) {
    return null;
  }

  return `${runDays} days running`;
}
