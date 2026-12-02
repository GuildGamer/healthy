import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Public } from '@thallesp/nestjs-better-auth';
import { GoogleWebhookService } from './google-webhook.service.js';

@Controller('webhooks')
export class GoogleWebhookController {
  constructor(private readonly webhooks: GoogleWebhookService) {}

  /**
   * Google Play Real-time developer notifications via Cloud Pub/Sub push.
   * Auth is the Pub/Sub OIDC bearer; `@Public()` skips the session check.
   */
  @Public()
  @Post('google')
  @HttpCode(200)
  async handle(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<{ received: true }> {
    const result = await this.webhooks.handlePush(authorization, body);
    if (result.success) {
      return { received: true };
    }

    if (result.error === 'google_disabled') {
      throw new ServiceUnavailableException('Google Play IAP is not configured');
    }

    if (result.error === 'unauthorized') {
      throw new UnauthorizedException('Invalid Pub/Sub push token');
    }

    throw new BadRequestException('Invalid Google notification');
  }
}
