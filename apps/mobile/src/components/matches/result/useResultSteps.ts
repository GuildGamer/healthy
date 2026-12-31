import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/api';
import { playMilestoneHaptic } from '@/lib/haptics';
import { BADGE_LANDS_MS } from './landing-motion';
import { type ResultStep, resultSteps } from './result-plan';
import { useContestBadges } from './useContestBadges';

interface ResultStepsOptions {
  board: MatchBoard;
  /** A week has no badges of its own; only the end of a contest does. */
  canEarnBadges: boolean;
  isStill: boolean;
}

interface ResultSteps {
  step: ResultStep;
  next: ResultStep | undefined;
  index: number;
  total: number;
  badges: readonly BadgePendingEvent[];
  /** Does nothing on the last step. */
  advance: () => void;
  /** Does nothing on the first step. */
  goBack: () => void;
}

/** Which step of the ending you are on, and the ways on and back. */
export function useResultSteps({ board, canEarnBadges, isStill }: ResultStepsOptions): ResultSteps {
  const [index, setIndex] = useState(0);
  // What you are handed is settled by the first tap; a late answer, or coming
  // back to the podium, changes nothing on screen.
  const [heldBadges, setHeldBadges] = useState<readonly BadgePendingEvent[] | null>(null);
  const freshBadges = useContestBadges(board.id, canEarnBadges && heldBadges === null);
  const badges = heldBadges ?? freshBadges;
  const steps = resultSteps(board, badges.length > 0);
  const next = steps[index + 1];
  const landing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(landing.current), []);

  function advance() {
    if (!next) {
      return;
    }

    clearTimeout(landing.current);
    if (next === 'badge') {
      landing.current = setTimeout(() => void playMilestoneHaptic(), isStill ? 0 : BADGE_LANDS_MS);
    }
    if (next === 'badge' && heldBadges === null) {
      // Seen here, so it is not handed over a second time on the way out.
      void apiClient.badges
        .markSeen({ eventIds: badges.map((event) => event.id) })
        .catch(() => undefined);
    }
    setHeldBadges(badges);
    setIndex(index + 1);
  }

  function goBack() {
    if (index === 0) {
      return;
    }

    clearTimeout(landing.current);
    setIndex(index - 1);
  }

  return {
    step: steps[index] ?? 'podium',
    next,
    index,
    total: steps.length,
    badges,
    advance,
    goBack,
  };
}
