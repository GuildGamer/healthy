import { fontSize, fontWeight, spacing } from '@product/brand';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckButton, DeckNavButton, DeckSheetMessage } from '@/components/deck';
import { trackEvent } from '@/lib/analytics';
import { goBackOrHome } from '@/lib/go-back';
import { clearPendingShareRoute } from '@/lib/share-card-session';
import type { ShareRoutePoint } from '@/lib/share-route-path';
import { SetSharePager, SHARE_PAGE_MARGIN } from '@/components/share';
import { type Theme, useThemedStyles } from '@/theme';
import { FRIEND_CHALLENGE_COPY } from './constants/friend-challenge';
import { friendChallengeSpec } from './friend-challenge';
import { useFriendChallenge } from './useFriendChallenge';
import { SHARE_COPY } from './constants/doing-copy';
import { posterShareText } from './share-poster';
import type { ShareFriend } from './types/friend-challenge';
import type { SharePoster } from './types/share-poster';
import { useActivityRunLine } from './useActivityRunLine';
import { useGymSharePhoto } from './useGymSharePhoto';
import { useShareClipMedia } from './useShareClipMedia';

/** Share a finish from history: the same cards as right after the set. */
export function ChallengeShareScreen({
  poster,
  friend = null,
  photoUri: photoUriProp,
  routePoints,
  runLine = null,
  clipId = null,
  userChallengeId,
}: {
  poster: SharePoster;
  /** Set when history opened this screen. Absent for a share that just finished. */
  friend?: ShareFriend | null;
  /** The gym selfie, only while it is still on the phone from this finish. */
  photoUri?: string;
  /** Walk path for this finish; history shares omit it. */
  routePoints?: ShareRoutePoint[];
  /**
   * Brand footer from progress shares (e.g. "2 days on"). When absent, the
   * member's current streak run line is used.
   */
  runLine?: string | null;
  /** When present, video ↔ poster pager — same as clip finish. */
  clipId?: string | null;
  userChallengeId?: string;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  // Hold the route for this screen; the session is cleared on leave so a later
  // history share for another finish never paints this path.
  const [heldRoutePoints] = useState(() => routePoints);
  const clipMedia = useShareClipMedia(clipId);
  const gymPhoto = useGymSharePhoto({
    userChallengeId: userChallengeId ?? friend?.userChallengeId,
    enabled: poster.kind === 'gym' && !photoUriProp,
  });
  const photoUri = photoUriProp ?? gymPhoto.photoUri;

  useEffect(
    () => () => {
      clearPendingShareRoute();
    },
    [],
  );
  const invite = useFriendChallenge({
    spec: friendChallengeSpec(friend?.source ?? { kind: 'day' }),
    isEligible: friend?.isEligible ?? false,
    userChallengeId: friend?.userChallengeId,
  });
  const activityRunLine = useActivityRunLine(userChallengeId ?? friend?.userChallengeId);
  const resolvedRunLine = runLine ?? activityRunLine;

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md },
      ]}
      testID="challenge-share-screen"
    >
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={() => goBackOrHome()}
          testID="share-close"
        />
        <Text style={styles.navTitle}>{SHARE_COPY.title}</Text>
        <View style={styles.navSpacer} />
      </View>
      {gymPhoto.isLoading && !photoUri && !clipId ? (
        <View style={styles.loading}>
          <ActivityIndicator />
        </View>
      ) : (
        <SetSharePager
          caption={posterShareText(poster)}
          clip={clipMedia.clip}
          destinationsDisabled={invite.isCreating}
          isClipLoading={clipMedia.isLoading}
          messages={
            invite.didFail ? <DeckSheetMessage message={FRIEND_CHALLENGE_COPY.failed} /> : null
          }
          onChallenge={invite.challengeFriend}
          onShared={(id) => {
            trackEvent('share_completed', {
              surface: 'challenge_poster',
              completed: true,
              destination: id,
            });
          }}
          photoUri={photoUri}
          poster={poster}
          routePoints={heldRoutePoints}
          runLine={resolvedRunLine}
          showChallenge={invite.isOffered}
        />
      )}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.lg,
      paddingHorizontal: SHARE_PAGE_MARGIN,
    },
    navTitle: {
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    navSpacer: {
      width: 40,
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
