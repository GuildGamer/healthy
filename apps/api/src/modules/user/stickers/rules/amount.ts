/**
 * Unbroken amount for a strength ladder: one set's count, plank seconds,
 * or GPS walk metres. Other sources do not count.
 */
export function strengthAmount(input: {
  metric: string;
  source: string;
  count: number;
  durationSeconds: number;
  distanceMeters: number;
}): number | null {
  if (input.metric === 'walk') {
    if (input.source !== 'in_app_gps') {
      return null;
    }
    return input.distanceMeters;
  }

  if (input.source !== 'in_app_pose') {
    return null;
  }

  if (input.metric === 'plank') {
    return input.durationSeconds;
  }

  return input.count;
}

export function isCameraPoseSet(source: string, metric: string): boolean {
  return source === 'in_app_pose' && metric !== 'walk';
}

export function isCountedSet(source: string, metric: string): boolean {
  if (isCameraPoseSet(source, metric)) {
    return true;
  }

  return metric === 'walk' && source === 'in_app_gps';
}
