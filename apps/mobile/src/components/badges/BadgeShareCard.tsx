import type { BadgeDefinition } from '@product/contract';
import type { ShareCorners } from '@/components/challenges/GymPhotoShareCard';
import type { BadgeShareContent, BadgeShareMoment, BadgeShareSize } from './badge-share-content';
import { BadgeCardShare } from './BadgeCardShare';
import { BadgeUnlockShare } from './BadgeUnlockShare';
import type { BadgeLevel } from './types';
import { visualOf } from './types';

interface BadgeShareCardProps {
  badge: BadgeDefinition;
  level: BadgeLevel;
  content: BadgeShareContent;
  moment: BadgeShareMoment;
  size: BadgeShareSize;
  corners?: ShareCorners;
  width: number;
  height: number;
}

/** Unlock or collectible card, drawn at the share design size. */
export function BadgeShareCard({
  badge,
  level,
  content,
  moment,
  size,
  corners = 'round',
  width,
  height,
}: BadgeShareCardProps) {
  const visual = visualOf(badge);

  if (moment === 'unlock') {
    return (
      <BadgeUnlockShare
        badge={visual}
        content={content}
        corners={corners}
        height={height}
        level={level}
        size={size}
        width={width}
      />
    );
  }

  return (
    <BadgeCardShare
      badge={visual}
      content={content}
      corners={corners}
      height={height}
      level={level}
      size={size}
      width={width}
    />
  );
}
