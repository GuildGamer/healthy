import type {
  BadgeAwardSourceKind,
  BadgeDefinition,
  BadgeRarity,
  BadgesDetailOutput,
} from '@product/contract';
import { progressFor, remainingFor, type BookFacts } from './badge-progress.js';

export type DetailAward = {
  level: number;
  count: number;
  firstEarnedAt: Date;
};

export type DetailEvent = {
  level: number;
  sourceKind: BadgeAwardSourceKind;
  sourceId: string;
  proofClipId: string | null;
  createdAt: Date;
};

export type ProofSource = {
  summary: string;
  durationSeconds: number | null;
  occurredAt: Date;
};

export function buildBadgeDetail(input: {
  badge: BadgeDefinition;
  award: DetailAward | null;
  events: readonly DetailEvent[];
  rarity: BadgeRarity | null;
  nextRarity: BadgeRarity | null;
  facts: BookFacts;
  proofSource: ProofSource | null;
}): BadgesDetailOutput {
  const level = clampLevel(input.award?.level ?? 0);
  const progress = progressFor(input.badge, input.facts, level);

  return {
    badge: input.badge,
    ladder: ladderFor(input.badge, input.events),
    rarity: input.rarity,
    nextRarity: input.nextRarity,
    best: progress?.best ?? null,
    remaining: remainingFor(progress),
    proof: proofFor(input.proofSource, latestProofClip(input.events)),
    level,
    count: input.award?.count ?? 0,
    earnedAt: input.award?.firstEarnedAt.toISOString() ?? null,
  };
}

function ladderFor(
  badge: BadgeDefinition,
  events: readonly DetailEvent[],
): BadgesDetailOutput['ladder'] {
  if (!badge.levels) {
    return [];
  }

  return badge.levels.thresholds.map((threshold, index) => {
    const level = index + 1;
    const earned = events.find((event) => event.level === level);
    return {
      level,
      threshold,
      earnedAt: earned?.createdAt.toISOString() ?? null,
    };
  });
}

function latestProofClip(events: readonly DetailEvent[]): string | null {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const clipId = events[index]?.proofClipId;
    if (clipId) {
      return clipId;
    }
  }

  return null;
}

function proofFor(
  source: ProofSource | null,
  proofClipId: string | null,
): BadgesDetailOutput['proof'] {
  if (!source) {
    return proofClipId ? { summary: 'The set that earned it', proofClipId } : null;
  }

  return { summary: source.summary, proofClipId };
}

function clampLevel(level: number): 0 | 1 | 2 | 3 {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
