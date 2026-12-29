import type { MatchStanding } from '@product/client';
import type { AccessibilityActionEvent, AccessibilityActionInfo } from 'react-native';
import { type FaceBadge, GroupFace } from './GroupFace';
import { displayNameFor, faceTapFor, sentToday } from './group-today';
import { BOARD_COPY } from './match-copy';

/** What a face on the live board does and shows, shared by the podium and the list. */
export interface BoardFaceHandlers {
  /** Today's ticks, cheers and nudges only mean something while it runs. */
  isOpen: boolean;
  onTapFace: (standing: MatchStanding) => void;
  onPreviewPhoto: (imageUri: string) => void;
  bumpKeys: Readonly<Record<string, number>>;
  pulseKeys: Readonly<Record<string, number>>;
}

const REACT_ACTION = 'react';

function badgeFor(standing: MatchStanding): FaceBadge {
  if (standing.doneToday && !standing.isPending) {
    return 'tick';
  }

  return sentToday(standing, 'nudge') ? 'bell' : null;
}

function canReact(standing: MatchStanding, { isOpen }: BoardFaceHandlers): boolean {
  return isOpen && faceTapFor(standing).kind !== 'none';
}

/**
 * The face sits inside a row that is itself a button, which a screen reader
 * reads as one thing. The cheer or nudge is offered there as an action.
 */
export function reactAccessibility(
  standing: MatchStanding,
  handlers: BoardFaceHandlers,
): {
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
} {
  if (!canReact(standing, handlers)) {
    return {};
  }

  const label = standing.doneToday
    ? BOARD_COPY.cheerAction(standing.displayName)
    : BOARD_COPY.nudgeAction(standing.displayName);
  return {
    accessibilityActions: [{ name: REACT_ACTION, label }],
    onAccessibilityAction: (event) => {
      if (event.nativeEvent.actionName === REACT_ACTION) {
        handlers.onTapFace(standing);
      }
    },
  };
}

/** Tap to cheer or nudge, hold to see the photo. With nothing to send, a tap opens the photo. */
export function BoardFace({
  standing,
  size,
  handlers,
}: {
  standing: MatchStanding;
  size: number;
  handlers: BoardFaceHandlers;
}) {
  const photo = standing.image ?? null;
  const openPhoto = photo ? () => handlers.onPreviewPhoto(photo) : undefined;

  return (
    <GroupFace
      accessibilityLabel={displayNameFor(standing)}
      badge={handlers.isOpen ? badgeFor(standing) : null}
      bumpKey={handlers.bumpKeys[standing.userId] ?? 0}
      image={photo}
      isRinged={handlers.isOpen && sentToday(standing, 'cheer') !== null}
      look={standing.isPending ? 'pending' : 'lit'}
      name={standing.displayName}
      onLongPress={openPhoto}
      onPress={canReact(standing, handlers) ? () => handlers.onTapFace(standing) : openPhoto}
      pulseKey={handlers.pulseKeys[standing.userId] ?? 0}
      size={size}
      testID={`match-face-${standing.userId}`}
      userId={standing.userId}
    />
  );
}
