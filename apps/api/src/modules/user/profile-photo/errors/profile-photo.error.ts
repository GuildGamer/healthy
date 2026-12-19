export type ProfilePhotoErrorCode =
  | 'invalid_photo'
  | 'storage_unavailable'
  | 'not_found';

export type ProfilePhotoError = {
  code: ProfilePhotoErrorCode;
};

export const PROFILE_PHOTO_INVALID_MESSAGE =
  'That photo could not be saved. Choose a JPEG or PNG and try again.';

export const PROFILE_PHOTO_STORAGE_UNAVAILABLE_MESSAGE =
  'Photo storage is not available right now. Try again later.';

export const PROFILE_PHOTO_NOT_FOUND_MESSAGE = 'Profile photo not found.';
