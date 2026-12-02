/**
 * Hosts this binary accepts for https invite, open, and report links.
 *
 * Baked into `extra.linkHosts` at prebuild from `LINK_HOST`. Production claims
 * beatset.tech plus the previous site. Staging claims only stage.beatset.tech.
 * Missing `extra` (unit tests, older binaries) falls back to production hosts
 * so current installs keep resolving.
 */

import Constants from 'expo-constants';

export const PRODUCTION_LINK_HOSTS = [
  'beatset.tech',
  'www.beatset.tech',
  'www.gethealthyapp.com',
  'gethealthyapp.com',
] as const;

export const PRODUCTION_CANONICAL_HOST = PRODUCTION_LINK_HOSTS[0];

export function linkHostsFromExtra(extra: unknown): readonly string[] {
  if (extra == null || typeof extra !== 'object') {
    return PRODUCTION_LINK_HOSTS;
  }

  const value = (extra as { linkHosts?: unknown }).linkHosts;
  if (!Array.isArray(value)) {
    return PRODUCTION_LINK_HOSTS;
  }

  const hosts = value.filter(
    (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
  );
  return hosts.length > 0 ? hosts : PRODUCTION_LINK_HOSTS;
}

export function acceptedLinkHosts(): ReadonlySet<string> {
  return new Set(linkHostsFromExtra(Constants.expoConfig?.extra));
}

/** Prefer the first claimed host when building a synthetic URL for path-only input. */
export function canonicalLinkHost(): string {
  return linkHostsFromExtra(Constants.expoConfig?.extra)[0] ?? PRODUCTION_CANONICAL_HOST;
}
