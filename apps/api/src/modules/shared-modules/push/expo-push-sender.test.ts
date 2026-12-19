import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Environment } from '../config/environment.js';
import { ExpoPushSender } from './expo-push-sender.js';

describe('ExpoPushSender', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends with an abort timeout so a hung Expo call cannot stall dispatch', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ status: 'ok' }] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const sender = new ExpoPushSender({ expoAccessToken: null } as Environment);
    await sender.send([
      {
        expoPushToken: 'ExponentPushToken[test]',
        title: 'Beatset',
        body: 'Time to move',
        data: {},
      },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as { signal?: AbortSignal };
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
