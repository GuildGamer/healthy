export { PointsModule } from './points.module.js';
export { PointsAwardService } from './points-award.service.js';
export {
  CONSISTENCY_SHOW_UP_POINTS,
  CONSISTENCY_STREAK_BONUS_CAP,
  CONSISTENCY_WEEK_COMPLETE_POINTS,
  consistencyPointsFor,
} from './constants/points.js';
export type { MeasuredWorkAwardInput, PointsAwardResult } from './types/points-award.js';
