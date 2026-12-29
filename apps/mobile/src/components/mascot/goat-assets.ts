import type { ImageSourcePropType } from 'react-native';
import type { GoatActivity } from './goat-activity';

export interface GoatClips {
  /** Small loop for a picker tile. */
  tile: ImageSourcePropType;
  /** The tile's key pose, shown when Reduce Motion is on. */
  tileStill: ImageSourcePropType;
  /** Large loop for the workout sheet. */
  sheet: ImageSourcePropType;
  sheetStill: ImageSourcePropType;
}

/**
 * The activity loops, animated WebP, transparent, at two sizes. Most are the
 * plain 3D figure (docs/design/figure); lunges, walk and any_daily are still the
 * goat (docs/design/mascot).
 */
export const GOAT_CLIPS: Record<GoatActivity, GoatClips> = {
  any_daily: {
    tile: require('../../../assets/mascot/tile/any_daily.webp'),
    tileStill: require('../../../assets/mascot/tile/any_daily-still.webp'),
    sheet: require('../../../assets/mascot/sheet/any_daily.webp'),
    sheetStill: require('../../../assets/mascot/sheet/any_daily-still.webp'),
  },
  pushups: {
    tile: require('../../../assets/mascot/tile/pushups.webp'),
    tileStill: require('../../../assets/mascot/tile/pushups-still.webp'),
    sheet: require('../../../assets/mascot/sheet/pushups.webp'),
    sheetStill: require('../../../assets/mascot/sheet/pushups-still.webp'),
  },
  squats: {
    tile: require('../../../assets/mascot/tile/squats.webp'),
    tileStill: require('../../../assets/mascot/tile/squats-still.webp'),
    sheet: require('../../../assets/mascot/sheet/squats.webp'),
    sheetStill: require('../../../assets/mascot/sheet/squats-still.webp'),
  },
  plank: {
    tile: require('../../../assets/mascot/tile/plank.webp'),
    tileStill: require('../../../assets/mascot/tile/plank-still.webp'),
    sheet: require('../../../assets/mascot/sheet/plank.webp'),
    sheetStill: require('../../../assets/mascot/sheet/plank-still.webp'),
  },
  jumping_jacks: {
    tile: require('../../../assets/mascot/tile/jumping_jacks.webp'),
    tileStill: require('../../../assets/mascot/tile/jumping_jacks-still.webp'),
    sheet: require('../../../assets/mascot/sheet/jumping_jacks.webp'),
    sheetStill: require('../../../assets/mascot/sheet/jumping_jacks-still.webp'),
  },
  burpees: {
    tile: require('../../../assets/mascot/tile/burpees.webp'),
    tileStill: require('../../../assets/mascot/tile/burpees-still.webp'),
    sheet: require('../../../assets/mascot/sheet/burpees.webp'),
    sheetStill: require('../../../assets/mascot/sheet/burpees-still.webp'),
  },
  sit_ups: {
    tile: require('../../../assets/mascot/tile/sit_ups.webp'),
    tileStill: require('../../../assets/mascot/tile/sit_ups-still.webp'),
    sheet: require('../../../assets/mascot/sheet/sit_ups.webp'),
    sheetStill: require('../../../assets/mascot/sheet/sit_ups-still.webp'),
  },
  mountain_climbers: {
    tile: require('../../../assets/mascot/tile/mountain_climbers.webp'),
    tileStill: require('../../../assets/mascot/tile/mountain_climbers-still.webp'),
    sheet: require('../../../assets/mascot/sheet/mountain_climbers.webp'),
    sheetStill: require('../../../assets/mascot/sheet/mountain_climbers-still.webp'),
  },
  lunges: {
    tile: require('../../../assets/mascot/tile/lunges.webp'),
    tileStill: require('../../../assets/mascot/tile/lunges-still.webp'),
    sheet: require('../../../assets/mascot/sheet/lunges.webp'),
    sheetStill: require('../../../assets/mascot/sheet/lunges-still.webp'),
  },
  walk: {
    tile: require('../../../assets/mascot/tile/walk.webp'),
    tileStill: require('../../../assets/mascot/tile/walk-still.webp'),
    sheet: require('../../../assets/mascot/sheet/walk.webp'),
    sheetStill: require('../../../assets/mascot/sheet/walk-still.webp'),
  },
};
