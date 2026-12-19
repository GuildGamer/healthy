import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendInBackground } from './send-in-background.js';

describe('sendInBackground', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs a rejection instead of leaving it unhandled', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    sendInBackground('mail', Promise.reject(new Error('SendByte email failed')));
    await vi.waitFor(() => {
      expect(error).toHaveBeenCalledWith('[mail] SendByte email failed');
    });

    process.off('unhandledRejection', onUnhandled);
    expect(unhandled).toEqual([]);
    expect(error).toHaveBeenCalledWith('[mail] SendByte email failed');
  });
});
