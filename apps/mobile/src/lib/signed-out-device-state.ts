import { disarmWalkOfferMonitor } from '@/lib/walk-offer-monitor';

/**
 * Drops signed-in background work that a cold start would otherwise resume:
 * the walk-offer watch lives in a document file and does not need Today.
 */
export async function forgetSignedInDeviceState(): Promise<void> {
  try {
    await disarmWalkOfferMonitor();
  } catch {
    // The next launch still reaches the signed-out screen without this watch.
  }
}
