import type { MeOutput } from '@product/client';
import { apiClient } from './api';
import { getSessionData, isEmailVerified, waitForSession } from './auth-client';
import { claimDeferredInviteToken, isMatchInviteToken } from './deferred-invite';
import { peekPendingMatchToken, takePendingMatchToken } from './pending-match-token';
import { postAuthRoute, type PostAuthHref } from './post-auth-route';
import { hasAnsweredRemindersIntro } from './reminders-intro';

export type ResolvePostAuthOptions = {
  /** Called whenever `/me` is loaded so the caller can seed React Query. */
  onMe?: (me: MeOutput) => void;
};

let inFlight: Promise<PostAuthHref | null> | null = null;
const onMeListeners = new Set<(me: MeOutput) => void>();

/**
 * Load session + `/me` and pick the next onboarding / app route.
 * Call after email login, Google OAuth, or cold launch with a cookie.
 *
 * Always attempts deferred-invite claim first (fail-soft) so Store installs
 * that land on onboarding still keep the Match token in SecureStore.
 *
 * Records the fitness category once when the profile has none yet. Workouts
 * stay empty until the person adds one.
 *
 * Concurrent callers share one `/me` and one category write so Google sign-in
 * cannot race the login screen against `onSignedIn`.
 */
export async function resolvePostAuthHref(
  options: ResolvePostAuthOptions = {},
): Promise<PostAuthHref | null> {
  if (options.onMe) {
    onMeListeners.add(options.onMe);
  }

  if (!inFlight) {
    inFlight = resolvePostAuthHrefOnce().finally(() => {
      inFlight = null;
      onMeListeners.clear();
    });
  }

  return inFlight;
}

/** Test helper so cases do not share a leftover in-flight promise. */
export function resetPostAuthResolveForTests(): void {
  inFlight = null;
  onMeListeners.clear();
}

async function resolvePostAuthHrefOnce(): Promise<PostAuthHref | null> {
  await claimDeferredInviteToken();

  const hasSession = await waitForSession();
  if (!hasSession) {
    return null;
  }

  const session = await getSessionData();
  let me = await apiClient.me();
  notifyMe(me);
  const name = me.name ?? session?.user.name;

  if (me.categories.length === 0 && Boolean(name?.trim())) {
    try {
      me = await apiClient.updateCategories({ categories: ['general'] });
      notifyMe(me);
    } catch {
      // Fail soft: Today can still show FirstRunCard until the next launch.
    }
  }

  const pendingToken = await peekPendingMatchToken();
  const hasPendingInvite = isMatchInviteToken(pendingToken);
  const remindersAsked = await hasAnsweredRemindersIntro(me.reminderEnabled);

  const route = postAuthRoute({
    emailVerified: isEmailVerified(session),
    name,
    countryCode: me.countryCode,
    hasPendingInvite,
    remindersAsked,
  });

  if (route !== '/(tabs)') {
    return route;
  }

  if (pendingToken) {
    const token = await takePendingMatchToken();
    if (token) {
      return `/match/${token}?join=auto`;
    }
  }

  return route;
}

function notifyMe(me: MeOutput): void {
  for (const listener of onMeListeners) {
    listener(me);
  }
}
