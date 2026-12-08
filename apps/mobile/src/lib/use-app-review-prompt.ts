import { useEffect, useRef } from 'react';
import { evaluateAppReviewEligibility } from './app-review-eligibility';
import { requestInAppReview } from './app-review';
import {
  markAppReviewPromptAttemptedThisSession,
  wasAppReviewPromptAttemptedThisSession,
  wasLastSuccessPenalty,
  wasMembershipCtaShownThisSession,
} from './app-review-session';
import {
  loadAppReviewState,
  saveAppReviewState,
  type AppReviewState,
} from './app-review-store';

const PROMPT_DELAY_MS = 1_500;

export type UseAppReviewPromptInput = {
  userId: string | null | undefined;
  dayKey: string | null | undefined;
  winLocked: boolean;
  /** Uncapped: a count clamped to the free-tier win target never clears the gate. */
  completedCountToday: number;
  currentStreakDays: number;
  /** When false, skip (queries still loading). */
  ready: boolean;
};

export type AttemptAppReviewPromptInput = {
  userId: string;
  dayKey: string;
  winLocked: boolean;
  completedCountToday: number;
  currentStreakDays: number;
  now?: Date;
};

export type AttemptAppReviewPromptResult =
  | { outcome: 'skipped'; reason: string }
  | { outcome: 'unavailable' }
  | { outcome: 'requested' };

function nextAppReviewState(
  result: Extract<ReturnType<typeof evaluateAppReviewEligibility>, { eligible: true }>,
  dayKey: string,
  previous: AppReviewState | null,
  now: Date,
): AppReviewState {
  return {
    lastPromptedAt: now.toISOString(),
    lastPromptDayKey: result.reason === 'win_locked' ? dayKey : (previous?.lastPromptDayKey ?? null),
    lastPromptedStreakMilestone:
      result.streakMilestone ?? previous?.lastPromptedStreakMilestone ?? null,
  };
}

/**
 * One automatic in-app review try. Persists the 90-day cooldown only when the
 * OS review API accepts the request — a missing native module must not burn it.
 */
export async function attemptAppReviewPrompt(
  input: AttemptAppReviewPromptInput,
): Promise<AttemptAppReviewPromptResult> {
  if (wasAppReviewPromptAttemptedThisSession()) {
    return { outcome: 'skipped', reason: 'already_attempted_this_session' };
  }

  const now = input.now ?? new Date();
  const state = await loadAppReviewState(input.userId);
  const result = evaluateAppReviewEligibility({
    now,
    dayKey: input.dayKey,
    winLocked: input.winLocked,
    completedCountToday: input.completedCountToday,
    currentStreakDays: input.currentStreakDays,
    wasPenalized: wasLastSuccessPenalty(),
    membershipCtaShownThisSession: wasMembershipCtaShownThisSession(),
    promptAttemptedThisSession: wasAppReviewPromptAttemptedThisSession(),
    state,
  });

  if (!result.eligible) {
    return { outcome: 'skipped', reason: result.reason };
  }

  markAppReviewPromptAttemptedThisSession();

  const requested = await requestInAppReview();
  if (!requested) {
    return { outcome: 'unavailable' };
  }

  await saveAppReviewState(input.userId, nextAppReviewState(result, input.dayKey, state, now));
  return { outcome: 'requested' };
}

/**
 * After a signature win on Home or Challenges, ask the OS for an in-app
 * store review. Never call from a button — Profile uses openWriteReviewPage.
 */
export function useAppReviewPrompt(input: UseAppReviewPromptInput): void {
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!input.ready || !input.userId || !input.dayKey) {
      return;
    }

    if (attemptedRef.current || wasAppReviewPromptAttemptedThisSession()) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        if (cancelled || attemptedRef.current) {
          return;
        }

        attemptedRef.current = true;
        const result = await attemptAppReviewPrompt({
          userId: input.userId!,
          dayKey: input.dayKey!,
          winLocked: input.winLocked,
          completedCountToday: input.completedCountToday,
          currentStreakDays: input.currentStreakDays,
        });

        if (cancelled) {
          return;
        }

        // Eligibility can fail without consuming the session flag; allow a later
        // Home update (e.g. win locks after refetch) to try again this mount.
        if (result.outcome === 'skipped') {
          attemptedRef.current = false;
        }
      })();
    }, PROMPT_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    input.ready,
    input.userId,
    input.dayKey,
    input.winLocked,
    input.completedCountToday,
    input.currentStreakDays,
  ]);
}
