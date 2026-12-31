import { useEffect, useState } from 'react';
import { SCROLL_MS, ZOOM_MS } from './constants';

export type StageView = 'podium' | 'place' | 'badge';

interface StageViewState {
  /** What to draw. On the way back it stays on the step being left until the podium is reached. */
  drawnView: StageView;
  moveMs: number;
  /** The podium has had its moment, so its confetti is not thrown again. */
  hasLeftPodium: boolean;
  /** Opened on a step already reached, coming back from the board: nothing lands again. */
  isSettled: boolean;
}

export function useStageView({
  view,
  isLower,
  isStill,
}: {
  view: StageView;
  /** You finished below the podium, so the stage scrolls down to you. */
  isLower: boolean;
  isStill: boolean;
}): StageViewState {
  const hasMoved = view !== 'podium';
  const [heldView, setHeldView] = useState(view);
  const [hasLeftPodium, setHasLeftPodium] = useState(hasMoved);
  const [isSettled, setIsSettled] = useState(hasMoved);
  const drawnView = isStill ? view : heldView;
  const moveMs = drawnView === 'place' && isLower ? SCROLL_MS : ZOOM_MS;

  if (hasMoved && heldView !== view) {
    setHeldView(view);
  }
  if (hasMoved && !hasLeftPodium) {
    setHasLeftPodium(true);
  }
  if (!hasMoved && isSettled) {
    setIsSettled(false);
  }

  useEffect(() => {
    if (hasMoved || heldView === 'podium') {
      return;
    }

    const timer = setTimeout(() => setHeldView('podium'), moveMs);
    return () => clearTimeout(timer);
  }, [hasMoved, heldView, moveMs]);

  return { drawnView, moveMs, hasLeftPodium, isSettled };
}
