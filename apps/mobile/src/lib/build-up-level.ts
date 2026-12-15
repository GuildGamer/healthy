export type BuildUpLevel = 'tick' | 'light' | 'medium' | 'heavy';

/**
 * How hard a progress bar should buzz at this fill. Under half stays a tick;
 * past that the hits grow until a heavy at full.
 */
export function buildUpLevel(fraction: number): BuildUpLevel {
  if (fraction >= 1) {
    return 'heavy';
  }
  if (fraction >= 0.8) {
    return 'medium';
  }
  if (fraction >= 0.5) {
    return 'light';
  }
  return 'tick';
}
