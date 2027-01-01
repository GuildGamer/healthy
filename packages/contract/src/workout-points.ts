import type { DeviceActivitySource, DeviceMetric } from './challenge-capture.js';
import { isPoseMetric } from './match-board.js';

/**
 * General points for one unit of measured work. Counted moves pay per rep,
 * plank pays per second, a walk pays per whole minute.
 */
export const WORK_POINTS_PER_UNIT = {
  pushups: 30,
  squats: 8,
  plank: 3,
  jumping_jacks: 5,
  burpees: 20,
  sit_ups: 8,
  mountain_climbers: 4,
  lunges: 8,
  walk: 15,
} as const;

export type WorkoutMetric = keyof typeof WORK_POINTS_PER_UNIT;

const SENSOR_WORK_SOURCES = new Set<DeviceActivitySource | 'in_app_walk'>([
  'in_app_pose',
  'in_app_gps',
  'in_app_walk',
  'healthkit',
  'health_connect',
]);

export function isWorkoutMetric(metric: string): metric is WorkoutMetric {
  return metric === 'walk' || isPoseMetric(metric);
}

export function isSensorWorkSource(source: string): boolean {
  return SENSOR_WORK_SOURCES.has(source as DeviceActivitySource | 'in_app_walk');
}

/** Whole units the work award is priced on. A walk under one minute pays nothing. */
export function measuredWorkAmount(input: {
  metric: DeviceMetric | string;
  count?: number | null;
  durationSeconds?: number | null;
}): number {
  if (input.metric === 'walk') {
    return Math.floor(Math.max(input.durationSeconds ?? 0, 0) / 60);
  }

  if (input.metric === 'plank') {
    return Math.max(input.count ?? input.durationSeconds ?? 0, 0);
  }

  return Math.max(input.count ?? 0, 0);
}

/** Work points for one sensor session. Non-workout metrics and short walks pay 0. */
export function workPointsFor(input: {
  metric: DeviceMetric | string;
  source: string;
  count?: number | null;
  durationSeconds?: number | null;
}): number {
  if (!isWorkoutMetric(input.metric) || !isSensorWorkSource(input.source)) {
    return 0;
  }

  return measuredWorkAmount(input) * WORK_POINTS_PER_UNIT[input.metric];
}
