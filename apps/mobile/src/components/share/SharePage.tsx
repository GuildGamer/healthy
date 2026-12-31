import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityCard, type ActivityCardContent } from '@/components/challenges/activity-cards';
import { GymPhotoShareCard } from '@/components/challenges/GymPhotoShareCard';
import { ProofVideoPlayer } from '@/components/challenges/ProofVideoPlayer';
import type { SharePoster } from '@/components/challenges/types/share-poster';
import type { ShareRoutePoint } from '@/lib/share-route-path';
import type { SetSharePage, SharePagerLayout } from './set-share-layout';
import type { SetShareClipMedia } from './types/set-share-clip-media';

type SharePageProps = {
  page: SetSharePage;
  layout: SharePagerLayout;
  clip: SetShareClipMedia | null;
  renderVideo?: (clip: SetShareClipMedia) => ReactNode;
  poster?: SharePoster;
  photoUri: string | null;
  content: ActivityCardContent;
  shownValue?: string;
  colourIndex: number;
  routePoints?: readonly ShareRoutePoint[];
  runLine: string | null;
};

/** One page of the share pager at its real pixel size: the clip, the selfie or a card. */
export function SharePage({
  page,
  layout,
  clip,
  renderVideo,
  poster,
  photoUri,
  content,
  shownValue,
  colourIndex,
  routePoints,
  runLine,
}: SharePageProps) {
  if (page === 'video') {
    return clip ? (
      <View style={[styles.video, layout.video]}>
        {renderVideo ? (
          renderVideo(clip)
        ) : (
          <ProofVideoPlayer
            contentFit="contain"
            fillParent
            posterUri={clip.posterFrameUri}
            uri={clip.playUri}
          />
        )}
      </View>
    ) : null;
  }

  if (page === 'photo') {
    return poster && photoUri ? (
      <GymPhotoShareCard
        {...layout.card}
        corners="round"
        photoUri={photoUri}
        poster={poster}
        runLine={runLine}
        testID="gym-photo-share-card"
      />
    ) : null;
  }

  return (
    <ActivityCard
      {...layout.card}
      colourIndex={colourIndex}
      content={content}
      kind={page}
      routePoints={routePoints}
      shownValue={shownValue}
      testID={`share-card-${page}`}
    />
  );
}

const styles = StyleSheet.create({
  video: {
    borderRadius: 12,
    overflow: 'hidden',
  },
});
