import type { ShareRoutePoint } from '@/lib/share-route-path';
import { type ActivityCardKind, cardColour } from './card-colors';
import type { ActivityCardContent } from './card-content';
import type { ActivityCardSize } from './CardSurface';
import { FrontPageCard } from './FrontPageCard';
import { StickerCard } from './StickerCard';
import { TicketCard } from './TicketCard';

/** What a finish goes out as: a ticket, stickers or a front page. */
export function ActivityCard({
  kind,
  colourIndex,
  routePoints,
  ...card
}: ActivityCardSize & {
  kind: ActivityCardKind;
  colourIndex: number;
  content: ActivityCardContent;
  shownValue?: string;
  /** Only a walk on this phone has one, and only the stickers draw it. */
  routePoints?: readonly ShareRoutePoint[];
  testID?: string;
}) {
  const colour = cardColour(kind, colourIndex);
  switch (kind) {
    case 'ticket':
      return <TicketCard {...card} colour={colour} />;
    case 'stickers':
      return <StickerCard {...card} colour={colour} routePoints={routePoints} />;
    case 'frontPage':
      return <FrontPageCard {...card} colour={colour} />;
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}
