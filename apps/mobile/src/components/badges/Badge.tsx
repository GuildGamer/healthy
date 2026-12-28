import { useId, useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { badgeNumber } from './badge-number';
import { BADGE_ASPECT, BADGE_STICKER_ASPECT, badgeSvg } from './badge-svg';
import { BadgeShine } from './BadgeShine';
import type { BadgeLevel, BadgeState, BadgeVisual } from './types';

interface BadgeProps {
  badge: BadgeVisual;
  level?: BadgeLevel;
  state: BadgeState;
  /** Width in points; the badge is a little taller than wide. */
  size: number;
  /** Times a repeatable badge was earned; shown as "×3" from 2. */
  count?: number;
  /** White band sweeping the face. Off under Reduce Motion. */
  shine?: boolean;
  /** Thick white die-cut edge. Share images only. */
  sticker?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * A badge: one hexagon for the whole set, in the group's colour, with its
 * illustration and number. Earned in colour, locked in grey, hidden as a "?".
 */
export function Badge({
  badge,
  level = 0,
  state,
  size,
  count,
  shine = false,
  sticker = false,
  accessibilityLabel,
  testID,
}: BadgeProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const number = sticker ? '' : badgeNumber(badge, level, state, count);
  const xml = useMemo(
    () => badgeSvg({ id: badge.id, group: badge.group, state, level, number, uid, sticker }),
    [badge.id, badge.group, state, level, number, uid, sticker],
  );
  const height = size / (sticker ? BADGE_STICKER_ASPECT : BADGE_ASPECT);

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? (state === 'hidden' ? 'Hidden badge' : undefined)}
      accessible={accessibilityLabel != null || state === 'hidden'}
      style={{ width: size, height }}
      testID={testID}
    >
      <SvgXml
        height={height}
        testID={testID ? `${testID}-art` : undefined}
        width={size}
        xml={xml}
      />
      {shine && !sticker && state === 'earned' ? <BadgeShine size={size} /> : null}
    </View>
  );
}
