import type { MatchBoard } from '@product/client';
import { badgeShareContent, type BadgeShareSize } from '@/components/badges/badge-share-content';
import { BadgeShareCard } from '@/components/badges/BadgeShareCard';
import type { BadgeLevel } from '@/components/badges/types';
import { AccoladeShareCard } from './AccoladeShareCard';
import type { CardSize } from './CardStage';
import { PlaceShareCard } from './PlaceShareCard';
import type { ResultShareCard } from './result-share-cards';
import { WeekPodiumShareCard } from './WeekPodiumShareCard';

interface ResultCardProps extends CardSize {
  board: MatchBoard;
  card: ResultShareCard;
  /** Only a badge has a tall version, for stories. */
  shape?: BadgeShareSize;
}

export function ResultCard({ board, card, shape = 'chat', ...size }: ResultCardProps) {
  switch (card.kind) {
    case 'badge': {
      const { badge } = card.event;
      const level = card.event.level as BadgeLevel;
      return (
        <BadgeShareCard
          {...size}
          badge={badge}
          content={badgeShareContent({
            badge,
            sharedLevel: level,
            moment: 'unlock',
            size: shape,
            detail: null,
            ownerName: null,
          })}
          level={level}
          moment="unlock"
          size={shape}
        />
      );
    }
    case 'accolade':
      return <AccoladeShareCard {...size} accolade={card.accolade} board={board} />;
    case 'weeks':
      return <WeekPodiumShareCard {...size} board={board} podium={card.podium} />;
    case 'place':
      return <PlaceShareCard {...size} board={board} />;
    default: {
      const exhaustive: never = card;
      return exhaustive;
    }
  }
}
