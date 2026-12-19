import { describe, expect, it } from 'vitest';
import { readEnvironment } from '../../modules/shared-modules/config/environment.js';
import { corsAllowedOrigins, isCorsOriginAllowed } from './cors-origins.js';

describe('corsAllowedOrigins', () => {
  it('allows the admin console, website, and local browsers', () => {
    const environment = readEnvironment({});
    const allowed = corsAllowedOrigins(environment);

    expect(allowed).toContain('http://localhost:3001');
    expect(allowed).toContain('https://beatset.tech');
    expect(allowed).toContain('https://www.beatset.tech');
    expect(isCorsOriginAllowed(undefined, allowed)).toBe(true);
    expect(isCorsOriginAllowed('https://evil.example', allowed)).toBe(false);
  });
});
