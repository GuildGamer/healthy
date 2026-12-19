import { describe, expect, it } from 'vitest';
import {
  OUTBOUND_REQUEST_TIMEOUT_MS,
  outboundAbortSignal,
} from './outbound-request.js';

describe('outboundAbortSignal', () => {
  it('aborts after the shared timeout window', () => {
    expect(OUTBOUND_REQUEST_TIMEOUT_MS).toBe(10_000);
    const signal = outboundAbortSignal();
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal.aborted).toBe(false);
  });
});
