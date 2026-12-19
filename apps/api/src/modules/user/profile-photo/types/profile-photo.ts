import type { ProfilePhotoMimeType } from '@product/contract';

export type StoredProfilePhoto = {
  image: string;
};

export type RemovedProfilePhoto = {
  image: null;
};

export type ProfilePhotoUpload = {
  imageBase64: string;
  mimeType: ProfilePhotoMimeType;
};

export type ProfilePhotoLocation = {
  userId: string;
  photoId: string;
};

export type ProfilePhotoExtension = 'jpg' | 'png';
