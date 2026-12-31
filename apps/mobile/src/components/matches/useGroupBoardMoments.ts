import type { MatchBoard, MatchStanding } from '@product/client';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { ConfettiBurstKind } from '@/components/celebration';
import { playTapHaptic } from '@/lib/haptics';
import { loadSeenBoardCheerKeys, markBoardCheersSeen } from '@/lib/seen-board-cheers';
import { boardCheerSeenKey, unseenBoardCheers } from './board-cheer-seen';
import { BOARD_MOMENT_COPY } from './constants/board-moment-copy';
import { detectRankPass } from './group-pass-moment';
import { membersWhoJustJoined } from './group-join-moment';
import { isWeekBoard } from './week-round';

const lastStandingsByMatch = new Map<string, readonly MatchStanding[]>();
const lastYourRankByMatch = new Map<string, number>();

function boardDayKey(match: MatchBoard): string {
  return match.dayStrip?.todayKey ?? new Date().toISOString().slice(0, 10);
}

function bumpFaceKeys(
  userIds: readonly string[],
  bump: Dispatch<SetStateAction<Record<string, number>>>,
) {
  if (userIds.length === 0) {
    return;
  }

  bump((current) => {
    const next = { ...current };
    for (const userId of userIds) {
      next[userId] = (next[userId] ?? 0) + 1;
    }
    return next;
  });
}

function pulseFaceKeys(
  userIds: readonly string[],
  pulse: Dispatch<SetStateAction<Record<string, number>>>,
) {
  if (userIds.length === 0) {
    return;
  }

  pulse((current) => {
    const next = { ...current };
    for (const userId of userIds) {
      next[userId] = (next[userId] ?? 0) + 1;
    }
    return next;
  });
}

type ConfettiState = {
  burstKey: number;
  kind: ConfettiBurstKind;
  useStreakColors: boolean;
};

/**
 * Joins, received cheers, passing someone, and outbound cheer bursts on the
 * live board. Uses an in-memory map for standings between refetches.
 */
export function useGroupBoardMoments(
  match: MatchBoard,
  showToast: (message: string) => void,
) {
  const [faceBumpKeys, setFaceBumpKeys] = useState<Record<string, number>>({});
  const [facePulseKeys, setFacePulseKeys] = useState<Record<string, number>>({});
  const [confetti, setConfetti] = useState<ConfettiState>({
    burstKey: 0,
    kind: 'cheer',
    useStreakColors: false,
  });
  const [yourRankPopKey, setYourRankPopKey] = useState(0);
  const [seenCheerKeys, setSeenCheerKeys] = useState<Set<string> | null>(null);
  const hasBaselineRef = useRef(false);
  const dayKey = boardDayKey(match);
  // A new week starts everyone level, which is not the same as passing them.
  const rankKey = isWeekBoard(match) ? `${match.id}:${match.weekInfo.week}` : match.id;

  useEffect(() => {
    let cancelled = false;
    hasBaselineRef.current = false;
    void loadSeenBoardCheerKeys(match.id, dayKey).then((keys) => {
      if (!cancelled) {
        setSeenCheerKeys(keys);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dayKey, match.id]);

  useEffect(() => {
    if (!seenCheerKeys) {
      return;
    }

    function fireCheerConfetti() {
      setConfetti({
        burstKey: Date.now(),
        kind: 'cheer',
        useStreakColors: false,
      });
    }

    const unseen = unseenBoardCheers(match.cheersToYouToday, seenCheerKeys, match.id, dayKey);
    for (const cheer of unseen) {
      const name =
        match.standings.find((row) => row.userId === cheer.fromUserId)?.displayName ?? 'Someone';
      showToast(BOARD_MOMENT_COPY.cheeredYou(name));
      void playTapHaptic();
      pulseFaceKeys([cheer.fromUserId], setFacePulseKeys);
      fireCheerConfetti();
    }
    if (unseen.length > 0) {
      void markBoardCheersSeen(match.id, dayKey, unseen);
      setSeenCheerKeys((current) => {
        const merged = new Set(current ?? []);
        for (const cheer of unseen) {
          merged.add(boardCheerSeenKey(match.id, dayKey, cheer));
        }
        return merged;
      });
    }

    if (!hasBaselineRef.current) {
      hasBaselineRef.current = true;
      lastStandingsByMatch.set(match.id, match.standings);
      const you = match.standings.find((row) => row.isYou);
      if (you) {
        lastYourRankByMatch.set(rankKey, you.rank);
      }
      return;
    }

    const previous = lastStandingsByMatch.get(match.id) ?? null;
    const joined = membersWhoJustJoined(previous, match.standings);
    for (const member of joined) {
      showToast(BOARD_MOMENT_COPY.memberJoined(member.displayName));
      void playTapHaptic();
    }
    if (joined.length > 0) {
      bumpFaceKeys(
        joined.map((row) => row.userId),
        setFaceBumpKeys,
      );
    }

    const you = match.standings.find((row) => row.isYou);
    const previousRank = lastYourRankByMatch.get(rankKey) ?? null;
    const pass = detectRankPass(previousRank, you?.rank ?? null);
    if (pass) {
      setYourRankPopKey((key) => key + 1);
      setConfetti({
        burstKey: Date.now(),
        kind: 'full',
        useStreakColors: false,
      });
    }
    if (you) {
      lastYourRankByMatch.set(rankKey, you.rank);
    }

    lastStandingsByMatch.set(match.id, match.standings);
  }, [dayKey, match, rankKey, seenCheerKeys, showToast]);

  function onCheerSent(standing: MatchStanding) {
    bumpFaceKeys([standing.userId], setFaceBumpKeys);
    setConfetti({
      burstKey: Date.now(),
      kind: 'cheer',
      useStreakColors: false,
    });
  }

  return {
    faceBumpKeys,
    facePulseKeys,
    confetti,
    yourRankPopKey,
    onCheerSent,
  };
}