import { Controller, Get, Param, Res } from '@nestjs/common';
import { Public } from '@thallesp/nestjs-better-auth';
import type { Response } from 'express';
import { PROFILE_PHOTO_REDIRECT_CACHE_CONTROL } from './constants/profile-photo.js';
import { PROFILE_PHOTO_NOT_FOUND_MESSAGE } from './errors/profile-photo.error.js';
import { ProfilePhotoService } from './profile-photo.service.js';

/** Avatars in groups and invite previews load without a session. */
@Controller('profile-photos')
export class ProfilePhotoReadController {
  constructor(private readonly profilePhotos: ProfilePhotoService) {}

  @Public()
  @Get(':userId/:photoId')
  async read(
    @Param('userId') userId: string,
    @Param('photoId') photoId: string,
    @Res() response: Response,
  ): Promise<void> {
    const signedUrl = await this.profilePhotos.signedUrlForCurrentPhoto(
      userId,
      photoId,
    );

    if (!signedUrl) {
      response.status(404).json({ message: PROFILE_PHOTO_NOT_FOUND_MESSAGE });
      return;
    }

    response.setHeader('Cache-Control', PROFILE_PHOTO_REDIRECT_CACHE_CONTROL);
    response.redirect(302, signedUrl);
  }
}
