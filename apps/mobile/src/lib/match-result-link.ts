/**
 * Maps a settlement-email `/matches/<id>/result` link onto the in-app result
 * screen. `https://<link-host>/matches/<id>/result` is the mail CTA;
 * `healthy://matches/<id>/result` is the custom-scheme handoff from the site.
 */

import { acceptedLinkHosts, canonicalLinkHost } from './link-hosts';

const APP_SCHEME = 'healthy:';
const MATCH_RESULT_PATH =
  /^\/matches\/([A-Za-z0-9_-]{8,128})\/result\/?$/;

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function matchIdFromPath(pathname: string): string | null {
  const match = normalizePath(pathname).match(MATCH_RESULT_PATH);
  return match?.[1] ?? null;
}

function hrefForMatchId(matchId: string): string {
  return `/matches/${matchId}/result`;
}

function fromPathValue(value: string): string | null {
  const path = value.startsWith('/') ? value : `/${value}`;
  const matchId = matchIdFromPath(path.split('?')[0] ?? path);
  return matchId ? hrefForMatchId(matchId) : null;
}

export function matchResultHrefFromUrl(raw: string): string | null {
  const value = raw.trim();
  if (value.length === 0) {
    return null;
  }

  if (value.startsWith('/')) {
    return fromPathValue(value);
  }

  // Expo's extractExpoPathFromURL drops the leading slash.
  if (value.startsWith('matches/')) {
    return fromPathValue(value);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol === 'https:' || url.protocol === 'http:') {
    if (!acceptedLinkHosts().has(url.hostname)) {
      return null;
    }
    const matchId = matchIdFromPath(url.pathname);
    return matchId ? hrefForMatchId(matchId) : null;
  }

  if (url.protocol !== APP_SCHEME) {
    return null;
  }

  // healthy://matches/<id>/result → hostname "matches", pathname "/<id>/result"
  const path = normalizePath(
    `${url.hostname ? `/${url.hostname}` : ''}${url.pathname}`,
  );
  const matchId = matchIdFromPath(path);
  return matchId ? hrefForMatchId(matchId) : null;
}

/** Absolute HTTPS form for docs/tests; host is the first claimed one. */
export function matchResultHttpsUrl(matchId: string): string {
  return `https://${canonicalLinkHost()}/matches/${matchId}/result`;
}
