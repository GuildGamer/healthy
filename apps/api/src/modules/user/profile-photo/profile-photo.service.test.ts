import { describe, expect, it, vi } from 'vitest';
import { ProfilePhotoService } from './profile-photo.service.js';
import { profilePhotoPublicUrl } from './profile-photo-url.js';

const user = { id: 'user-1', email: 'ada@example.com', name: 'Ada' };
const apiOrigin = 'https://api.example.test';

/** 1×1 JPEG. */
const JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

function createService(options: {
  image?: string | null;
  storageMode?: 'disabled' | 's3';
  head?: 'jpg' | 'png' | null;
}) {
  let image = options.image ?? null;
  const prisma = {
    user: {
      findUnique: vi.fn(async () => ({ image })),
      update: vi.fn(async ({ data }: { data: { image: string | null } }) => {
        image = data.image;
        return { image };
      }),
    },
  };
  const storage = {
    put: vi.fn(async () => undefined),
    delete: vi.fn(async () => undefined),
    head: vi.fn(async (key: string) => {
      if (options.head === 'jpg' && key.endsWith('.jpg')) {
        return { byteSize: 12, contentType: 'image/jpeg', checksumSha256Base64: null };
      }
      if (options.head === 'png' && key.endsWith('.png')) {
        return { byteSize: 12, contentType: 'image/png', checksumSha256Base64: null };
      }
      return null;
    }),
    presignGet: vi.fn(async (key: string) => `https://storage.example.test/${key}`),
  };
  const environment = {
    betterAuthUrl: apiOrigin,
    storage:
      options.storageMode === 'disabled'
        ? { mode: 'disabled' as const }
        : { mode: 's3' as const },
  };

  return {
    service: new ProfilePhotoService(
      prisma as never,
      storage as never,
      environment as never,
    ),
    prisma,
    storage,
    currentImage: () => image,
  };
}

describe('ProfilePhotoService', () => {
  it('rejects bytes that are not the declared image type', async () => {
    const { service, storage } = createService({});

    await expect(
      service.upload(user, { imageBase64: JPEG_BASE64, mimeType: 'image/png' }),
    ).resolves.toEqual({ success: false, error: { code: 'invalid_photo' } });
    expect(storage.put).not.toHaveBeenCalled();
  });

  it('stores the photo and replaces the previous object', async () => {
    const previousId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const previous = profilePhotoPublicUrl(apiOrigin, user.id, previousId);
    const { service, storage, currentImage } = createService({ image: previous });

    const result = await service.upload(user, {
      imageBase64: JPEG_BASE64,
      mimeType: 'image/jpeg',
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data.image.startsWith(`${apiOrigin}/profile-photos/${user.id}/`)).toBe(
      true,
    );
    expect(currentImage()).toBe(result.data.image);
    expect(storage.put).toHaveBeenCalledTimes(1);
    expect(storage.delete).toHaveBeenCalledWith(
      `profile-photos/${user.id}/${previousId}.jpg`,
    );
    expect(storage.delete).toHaveBeenCalledWith(
      `profile-photos/${user.id}/${previousId}.png`,
    );
  });

  it('clears the photo and deletes the stored object', async () => {
    const photoId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const image = profilePhotoPublicUrl(apiOrigin, user.id, photoId);
    const { service, storage, currentImage } = createService({ image });

    await expect(service.remove(user)).resolves.toEqual({
      success: true,
      data: { image: null },
    });
    expect(currentImage()).toBeNull();
    expect(storage.delete).toHaveBeenCalledWith(
      `profile-photos/${user.id}/${photoId}.jpg`,
    );
  });

  it('does not sign a photo id the user row no longer points at', async () => {
    const currentId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const oldId = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
    const { service, storage } = createService({
      image: profilePhotoPublicUrl(apiOrigin, user.id, currentId),
      head: 'jpg',
    });

    await expect(service.signedUrlForCurrentPhoto(user.id, oldId)).resolves.toBeNull();
    expect(storage.presignGet).not.toHaveBeenCalled();
  });

  it('signs the current photo', async () => {
    const photoId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const { service } = createService({
      image: profilePhotoPublicUrl(apiOrigin, user.id, photoId),
      head: 'jpg',
    });

    await expect(service.signedUrlForCurrentPhoto(user.id, photoId)).resolves.toBe(
      `https://storage.example.test/profile-photos/${user.id}/${photoId}.jpg`,
    );
  });

  it('fails closed when storage is not configured', async () => {
    const { service } = createService({ storageMode: 'disabled' });

    await expect(
      service.upload(user, { imageBase64: JPEG_BASE64, mimeType: 'image/jpeg' }),
    ).resolves.toEqual({
      success: false,
      error: { code: 'storage_unavailable' },
    });
  });
});
