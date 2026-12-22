import type {
  StickerAwardSourceKind,
  StickerDefinition,
  StickerRarity,
  StickersDetailOutput,
} from '@product/contract';
import { progressFor, remainingFor, type BookFacts } from './sticker-progress.js';

export type DetailAward = {
  level: number;
  count: number;
  firstEarnedAt: Date;
};

export type DetailEvent = {
  level: number;
  sourceKind: StickerAwardSourceKind;
  sourceId: string;
  proofClipId: string | null;
  createdAt: Date;
};

export type ProofSource = {
  summary: string;
  durationSeconds: number | null;
  occurredAt: Date;
};

export function buildStickerDetail(input: {
  sticker: StickerDefinition;
  award: DetailAward | null;
  events: readonly DetailEvent[];
  rarity: StickerRarity | null;
  facts: BookFacts;
  proofSource: ProofSource | null;
}): StickersDetailOutput {
  const level = clampLevel(input.award?.level ?? 0);
  const progress = progressFor(input.sticker, input.facts, level);

  return {
    sticker: input.sticker,
    ladder: ladderFor(input.sticker, input.events),
    rarity: input.rarity,
    best: progress?.best ?? null,
    remaining: remainingFor(progress),
    proof: proofFor(input.proofSource, latestProofClip(input.events)),
    level,
    count: input.award?.count ?? 0,
    earnedAt: input.award?.firstEarnedAt.toISOString() ?? null,
  };
}

function ladderFor(
  sticker: StickerDefinition,
  events: readonly DetailEvent[],
): StickersDetailOutput['ladder'] {
  if (!sticker.levels) {
    return [];
  }

  return sticker.levels.thresholds.map((threshold, index) => {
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
): StickersDetailOutput['proof'] {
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
