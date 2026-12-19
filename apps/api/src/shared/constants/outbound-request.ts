/** Upper bound for Expo, vision, Play, and object-storage HTTP calls. */
export const OUTBOUND_REQUEST_TIMEOUT_MS = 10_000;

export function outboundAbortSignal(): AbortSignal {
  return AbortSignal.timeout(OUTBOUND_REQUEST_TIMEOUT_MS);
}
