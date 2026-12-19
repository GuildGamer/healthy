import { Module } from '@nestjs/common';
import { StorageModule } from '../../shared-modules/storage/index.js';
import { ProfilePhotoReadController } from './profile-photo-read.controller.js';
import { ProfilePhotoController } from './profile-photo.controller.js';
import { ProfilePhotoService } from './profile-photo.service.js';

@Module({
  imports: [StorageModule],
  controllers: [ProfilePhotoController, ProfilePhotoReadController],
  providers: [ProfilePhotoService],
  exports: [ProfilePhotoService],
})
export class ProfilePhotoModule {}
