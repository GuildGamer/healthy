import Animated from 'react-native-reanimated';
import { useCountUp, usePop } from '@/components/celebration';
import type { ShareCorners } from './GymPhotoShareCard';
import { posterHeroNumber } from './success-poster-hero';
import { SharePosterCard } from './SharePosterCard';
import type { ShareFillId } from './share-fill';
import type { SharePoster } from './types/share-poster';

type SuccessSharePosterProps = {
  poster: SharePoster;
  runDays: number | null;
  fillId?: ShareFillId;
  corners?: ShareCorners;
  width?: number;
  height?: number;
  testID?: string;
};

/** Finish-card poster with a subtle entrance and a counted-up hero numeral. */
export function SuccessSharePoster({
  poster,
  runDays,
  fillId,
  corners = 'round',
  width,
  height,
  testID,
}: SuccessSharePosterProps) {
  const entranceStyle = usePop(1);
  const heroTarget = posterHeroNumber(poster);
  const heroValue = useCountUp({
    to: heroTarget ?? 0,
    active: heroTarget != null,
    withHaptics: true,
  });
  const displayPoster: SharePoster =
    heroTarget != null ? { ...poster, value: String(heroValue) } : poster;

  return (
    <Animated.View style={entranceStyle}>
      <SharePosterCard
        corners={corners}
        fillId={fillId}
        height={height}
        poster={displayPoster}
        runDays={runDays}
        testID={testID}
        width={width}
      />
    </Animated.View>
  );
}