import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { ORPCError } from '@orpc/server';
import { appContract } from '@product/contract';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import {
  PROFILE_PHOTO_INVALID_MESSAGE,
  PROFILE_PHOTO_STORAGE_UNAVAILABLE_MESSAGE,
} from './errors/profile-photo.error.js';
import type { ProfilePhotoError } from './errors/profile-photo.error.js';
import { ProfilePhotoService } from './profile-photo.service.js';

@Controller()
export class ProfilePhotoController {
  constructor(private readonly profilePhotos: ProfilePhotoService) {}

  @Implement(appContract.uploadProfilePhoto)
  uploadProfilePhoto(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.uploadProfilePhoto).handler(async ({ input }) => {
      const result = await this.profilePhotos.upload(user, input);
      if (!result.success) {
        throw profilePhotoClientError(result.error);
      }

      return result.data;
    });
  }

  @Implement(appContract.removeProfilePhoto)
  removeProfilePhoto(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.removeProfilePhoto).handler(async () => {
      const result = await this.profilePhotos.remove(user);
      if (!result.success) {
        throw profilePhotoClientError(result.error);
      }

      return result.data;
    });
  }
}

function profilePhotoClientError(
  error: ProfilePhotoError,
): ORPCError<'BAD_REQUEST' | 'INTERNAL_SERVER_ERROR', undefined> {
  if (error.code === 'invalid_photo') {
    return new ORPCError('BAD_REQUEST', { message: PROFILE_PHOTO_INVALID_MESSAGE });
  }

  return new ORPCError('INTERNAL_SERVER_ERROR', {
    message: PROFILE_PHOTO_STORAGE_UNAVAILABLE_MESSAGE,
  });
}
