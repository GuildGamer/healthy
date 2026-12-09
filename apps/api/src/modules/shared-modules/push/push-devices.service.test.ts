import { describe, expect, it, vi } from 'vitest';
import { PushDevicesService } from './push-devices.service.js';

describe('PushDevicesService', () => {
  it('deactivates prior tokens for the same user and installation', async () => {
    const prisma = {
      pushDevice: {
        upsert: vi.fn().mockResolvedValue({
          expoPushToken: 'token-new',
          platform: 'ios',
          isActive: true,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const service = new PushDevicesService(prisma as never);

    await service.register(
      { id: 'u1' } as never,
      'token-new',
      'ios',
      'install-1',
    );

    expect(prisma.pushDevice.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { expoPushToken: 'token-new' },
        create: expect.objectContaining({
          installationId: 'install-1',
          userId: 'u1',
        }),
        update: expect.objectContaining({
          installationId: 'install-1',
          isActive: true,
        }),
      }),
    );
    expect(prisma.pushDevice.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 'u1',
        installationId: 'install-1',
        isActive: true,
        NOT: { expoPushToken: 'token-new' },
      },
      data: { isActive: false },
    });
  });

  it('skips install cleanup when no installation id is sent', async () => {
    const prisma = {
      pushDevice: {
        upsert: vi.fn().mockResolvedValue({
          expoPushToken: 'token-a',
          platform: 'android',
          isActive: true,
        }),
        updateMany: vi.fn(),
      },
    };
    const service = new PushDevicesService(prisma as never);

    await service.register({ id: 'u1' } as never, 'token-a', 'android');

    expect(prisma.pushDevice.updateMany).not.toHaveBeenCalled();
  });
});
