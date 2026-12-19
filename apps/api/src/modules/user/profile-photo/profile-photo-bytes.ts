import type { ProfilePhotoMimeType } from '@product/contract';

const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

export function decodeProfilePhoto(
  imageBase64: string,
  mimeType: ProfilePhotoMimeType,
): Buffer | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
    return null;
  }

  const body = Buffer.from(imageBase64, 'base64');
  if (body.byteLength === 0) {
    return null;
  }

  if (mimeType === 'image/jpeg' && body.subarray(0, 3).equals(JPEG_MAGIC)) {
    return body;
  }

  if (mimeType === 'image/png' && body.subarray(0, 4).equals(PNG_MAGIC)) {
    return body;
  }

  return null;
}

export function extensionForMimeType(mimeType: ProfilePhotoMimeType): 'jpg' | 'png' {
  return mimeType === 'image/png' ? 'png' : 'jpg';
}

export function mimeTypeForExtension(extension: 'jpg' | 'png'): ProfilePhotoMimeType {
  return extension === 'png' ? 'image/png' : 'image/jpeg';
}
