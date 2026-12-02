/**
 * Maps an invite URL onto `app/match/[token]`.
 *
 * New shares are `https://<link-host>/match/<token>`. Production also accepts
 * the previous site and www. Staging binaries accept only stage.beatset.tech.
 * `healthy://` is only the fallback the website fires from inside a webview.
 */

import { acceptedLinkHosts } from './link-hosts';

const APP_SCHEME = 'healthy:';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const INVITE_PATH_PATTERN = /^\/match\/([A-Za-z0-9_-]{8,64})\/?$/;

export function inviteHrefFromUrl(value: string): `/match/${string}` | null {
  const url = parseUrl(value);
  if (!url) {
    return null;
  }

  const token = tokenFromInviteUrl(url);
  if (!token) {
    return null;
  }

  return `/match/${token}`;
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value.trim());
  } catch {
    return null;
  }
}

function tokenFromInviteUrl(url: URL): string | null {
  if (url.protocol === 'https:' || url.protocol === 'http:') {
    return tokenFromWebInvite(url);
  }

  if (url.protocol === APP_SCHEME) {
    return tokenFromAppScheme(url);
  }

  return null;
}

function tokenFromWebInvite(url: URL): string | null {
  if (!acceptedLinkHosts().has(url.hostname)) {
    return null;
  }

  return INVITE_PATH_PATTERN.exec(url.pathname)?.[1] ?? null;
}

function tokenFromAppScheme(url: URL): string | null {
  const fromPath = INVITE_PATH_PATTERN.exec(url.pathname)?.[1];
  if (fromPath) {
    return fromPath;
  }

  if (url.hostname !== 'match') {
    return null;
  }

  const token = url.pathname.replace(/^\/+|\/+$/g, '');
  if (!TOKEN_PATTERN.test(token)) {
    return null;
  }

  return token;
}
