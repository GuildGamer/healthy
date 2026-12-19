import { Module } from '@nestjs/common';
import { ProfilePhotoModule } from '../profile-photo/index.js';
import { AccountController } from './account.controller.js';
import { AccountDeletionService } from './account-deletion.service.js';

@Module({
  imports: [ProfilePhotoModule],
  controllers: [AccountController],
  providers: [AccountDeletionService],
})
export class AccountModule {}
