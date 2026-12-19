import type { Environment } from '../../modules/shared-modules/config/environment.js';

const LOCAL_BROWSER_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:4321',
  'http://localhost:8081',
] as const;

/**
 * Browser origins allowed to send credentialed requests. Native apps send no
 * Origin header, so they are unaffected.
 */
export function corsAllowedOrigins(environment: Environment): string[] {
  const origins = new Set<string>([
    environment.adminAppUrl,
    environment.websiteUrl,
    wwwOrigin(environment.websiteUrl),
  ]);

  if (environment.isLocal) {
    for (const origin of LOCAL_BROWSER_ORIGINS) {
      origins.add(origin);
    }
  }

  return [...origins];
}

export function isCorsOriginAllowed(
  origin: string | undefined,
  allowed: readonly string[],
): boolean {
  if (!origin) {
    return true;
  }

  return allowed.includes(origin);
}

function wwwOrigin(websiteUrl: string): string {
  try {
    const url = new URL(websiteUrl);
    if (url.hostname.startsWith('www.')) {
      return url.origin;
    }

    url.hostname = `www.${url.hostname}`;
    return url.origin;
  } catch {
    return websiteUrl;
  }
}
