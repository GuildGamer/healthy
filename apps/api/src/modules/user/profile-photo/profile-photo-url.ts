import { PROFILE_PHOTO_OBJECT_PREFIX } from './constants/profile-photo.js';
import type {
  ProfilePhotoExtension,
  ProfilePhotoLocation,
} from './types/profile-photo.js';

const PHOTO_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function profilePhotoPublicUrl(
  apiOrigin: string,
  userId: string,
  photoId: string,
): string {
  return `${apiOrigin.replace(/\/$/, '')}/profile-photos/${userId}/${photoId}`;
}

export function profilePhotoObjectKey(
  location: ProfilePhotoLocation,
  extension: ProfilePhotoExtension,
): string {
  return `${PROFILE_PHOTO_OBJECT_PREFIX}/${location.userId}/${location.photoId}.${extension}`;
}

/**
 * Reads a stored profile-photo URL back into its object key parts.
 * Google and other remote URLs return null.
 */
export function parseProfilePhotoUrl(
  image: string | null | undefined,
  apiOrigin: string,
): ProfilePhotoLocation | null {
  if (!image) {
    return null;
  }

  const prefix = `${apiOrigin.replace(/\/$/, '')}/profile-photos/`;
  if (!image.startsWith(prefix)) {
    return null;
  }

  const [userId, photoId, extra] = image.slice(prefix.length).split('/');
  if (!userId || !photoId || extra !== undefined || !PHOTO_ID_PATTERN.test(photoId)) {
    return null;
  }

  return { userId, photoId };
}

export function isProfilePhotoId(photoId: string): boolean {
  return PHOTO_ID_PATTERN.test(photoId);
}
