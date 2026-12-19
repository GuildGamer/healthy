import { AsyncLocalStorage } from 'node:async_hooks';
import type { BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';

/**
 * Expo waits for this scheme after Google. Callback failures must land here
 * instead of the API HTML error page, or the auth session never closes.
 */
export const MOBILE_OAUTH_ERROR_URL = 'healthy:///';

type OAuthCallbackHold = {
  identifier: string;
  released: boolean;
};

const oauthCallbackHold = new AsyncLocalStorage<OAuthCallbackHold>();

export function isOAuthCallbackPath(path: string | undefined): boolean {
  return typeof path === 'string' && path.startsWith('/callback/');
}

export function readQueryState(query: unknown): string | null {
  if (!query || typeof query !== 'object' || !('state' in query)) {
    return null;
  }

  const state = query.state;
  if (typeof state !== 'string' || state.length === 0) {
    return null;
  }

  return state;
}

export function shouldHoldOAuthStateDelete(
  identifier: string,
  hold: OAuthCallbackHold | undefined,
): boolean {
  if (!hold || hold.released) {
    return false;
  }

  return hold.identifier === identifier;
}

export function beginOAuthCallbackHold(identifier: string): OAuthCallbackHold {
  const hold: OAuthCallbackHold = { identifier, released: false };
  oauthCallbackHold.enterWith(hold);
  return hold;
}

export function currentOAuthCallbackHold(): OAuthCallbackHold | undefined {
  return oauthCallbackHold.getStore();
}

export function releaseOAuthCallbackHold(): string | null {
  const hold = oauthCallbackHold.getStore();
  if (!hold || hold.released) {
    return null;
  }

  hold.released = true;
  return hold.identifier;
}

/**
 * Drop the held OAuth state after the session exists, or after the callback
 * fails. A leftover row expires on its own if delete fails.
 */
export async function consumeReleasedOAuthState(
  deleteVerification: (identifier: string) => Promise<void>,
): Promise<void> {
  const identifier = releaseOAuthCallbackHold();
  if (!identifier) {
    return;
  }

  try {
    await deleteVerification(identifier);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'unknown error';
    // eslint-disable-next-line no-console
    console.error(`[oauth-callback-state] ${message}`);
  }
}

/**
 * Better Auth deletes the verification row as soon as the callback parses it,
 * before Google code exchange and session creation. A second load of the same
 * callback then sees "verification not found". Hold that delete until the
 * session is created, then consume the row.
 */
export function oauthCallbackStatePlugin(): BetterAuthPlugin {
  return {
    id: 'oauth-callback-state',
    hooks: {
      before: [
        {
          matcher: (context) => isOAuthCallbackPath(context.path),
          handler: createAuthMiddleware(async (ctx) => {
            const state = readQueryState(ctx.query);
            if (!state) {
              return;
            }

            beginOAuthCallbackHold(state);
          }),
        },
      ],
      after: [
        {
          matcher: (context) => isOAuthCallbackPath(context.path),
          handler: createAuthMiddleware(async (ctx) => {
            await consumeReleasedOAuthState((identifier) =>
              ctx.context.internalAdapter.deleteVerificationByIdentifier(identifier),
            );
          }),
        },
      ],
    },
  };
}
