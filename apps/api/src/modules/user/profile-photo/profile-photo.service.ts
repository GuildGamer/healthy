import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { PROFILE_PHOTO_MAX_BASE64_LENGTH } from '@product/contract';
import type { PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import type { Result } from '../../../shared/types/result.js';
import { ENVIRONMENT, type Environment } from '../../shared-modules/config/index.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  OBJECT_STORAGE,
  type ObjectStorage,
} from '../../shared-modules/storage/index.js';
import { PROFILE_PHOTO_SIGNED_URL_TTL_SECONDS } from './constants/profile-photo.js';
import type { ProfilePhotoError } from './errors/profile-photo.error.js';
import {
  decodeProfilePhoto,
  extensionForMimeType,
} from './profile-photo-bytes.js';
import {
  isProfilePhotoId,
  parseProfilePhotoUrl,
  profilePhotoObjectKey,
  profilePhotoPublicUrl,
} from './profile-photo-url.js';
import type {
  ProfilePhotoExtension,
  ProfilePhotoLocation,
  ProfilePhotoUpload,
  RemovedProfilePhoto,
  StoredProfilePhoto,
} from './types/profile-photo.js';

const PROFILE_PHOTO_EXTENSIONS: readonly ProfilePhotoExtension[] = ['jpg', 'png'];

@Injectable()
export class ProfilePhotoService {
  private readonly logger = new Logger(ProfilePhotoService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  async upload(
    currentUser: AuthenticatedUser | null | undefined,
    input: ProfilePhotoUpload,
  ): Promise<Result<StoredProfilePhoto, ProfilePhotoError>> {
    const user = requireUser(currentUser);

    if (input.imageBase64.length > PROFILE_PHOTO_MAX_BASE64_LENGTH) {
      return { success: false, error: { code: 'invalid_photo' } };
    }

    const body = decodeProfilePhoto(input.imageBase64, input.mimeType);
    if (!body) {
      return { success: false, error: { code: 'invalid_photo' } };
    }

    if (this.environment.storage.mode === 'disabled') {
      return { success: false, error: { code: 'storage_unavailable' } };
    }

    const location: ProfilePhotoLocation = {
      userId: user.id,
      photoId: randomUUID(),
    };
    const extension = extensionForMimeType(input.mimeType);
    const objectKey = profilePhotoObjectKey(location, extension);
    const image = profilePhotoPublicUrl(
      this.environment.betterAuthUrl,
      location.userId,
      location.photoId,
    );

    try {
      await this.storage.put({
        key: objectKey,
        body,
        contentType: input.mimeType,
      });
    } catch (error) {
      this.logger.warn(`Failed to store profile photo for ${user.id}`, error);
      return { success: false, error: { code: 'storage_unavailable' } };
    }

    const previous = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { image: true },
    });

    try {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { image },
      });
    } catch (error) {
      await this.deleteObject(objectKey);
      throw error;
    }

    await this.deleteStoredPhoto(previous?.image, user.id);
    return { success: true, data: { image } };
  }

  async remove(
    currentUser: AuthenticatedUser | null | undefined,
  ): Promise<Result<RemovedProfilePhoto, ProfilePhotoError>> {
    const user = requireUser(currentUser);
    const previous = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { image: true },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { image: null },
    });

    await this.deleteStoredPhoto(previous?.image, user.id);
    return { success: true, data: { image: null } };
  }

  /**
   * Signed URL for the photo the user row still points at.
   * A replaced or removed photo returns null so the old URL stops working.
   */
  async signedUrlForCurrentPhoto(
    userId: string,
    photoId: string,
  ): Promise<string | null> {
    if (!isProfilePhotoId(photoId)) {
      return null;
    }

    const expected = profilePhotoPublicUrl(
      this.environment.betterAuthUrl,
      userId,
      photoId,
    );
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { image: true },
    });

    if (user?.image !== expected) {
      return null;
    }

    if (this.environment.storage.mode === 'disabled') {
      return null;
    }

    const location = { userId, photoId };
    for (const extension of PROFILE_PHOTO_EXTENSIONS) {
      const key = profilePhotoObjectKey(location, extension);
      try {
        const head = await this.storage.head(key);
        if (!head) {
          continue;
        }

        return await this.storage.presignGet(
          key,
          PROFILE_PHOTO_SIGNED_URL_TTL_SECONDS,
        );
      } catch (error) {
        this.logger.warn(`Failed to sign profile photo ${photoId}`, error);
        return null;
      }
    }

    return null;
  }

  /** Best-effort delete after the user row no longer points at the object. */
  async deleteStoredPhoto(
    image: string | null | undefined,
    userId: string,
  ): Promise<void> {
    const location = parseProfilePhotoUrl(image, this.environment.betterAuthUrl);
    if (!location || location.userId !== userId) {
      return;
    }

    for (const extension of PROFILE_PHOTO_EXTENSIONS) {
      await this.deleteObject(profilePhotoObjectKey(location, extension));
    }
  }

  private async deleteObject(key: string): Promise<void> {
    if (this.environment.storage.mode === 'disabled') {
      return;
    }

    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Failed to delete profile photo ${key}`, error);
    }
  }
}
