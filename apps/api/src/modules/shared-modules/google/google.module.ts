import { Module } from '@nestjs/common';
import { ENVIRONMENT } from '../config/config.tokens.js';
import type { Environment } from '../config/environment.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';
import { createGooglePlayClient } from './google-play-client.js';
import { GooglePurchaseService } from './google-purchase.service.js';
import { GoogleWebhookController } from './google-webhook.controller.js';
import { GoogleWebhookService } from './google-webhook.service.js';
import { GOOGLE_PLAY_CLIENT } from './google.tokens.js';

@Module({
  imports: [SubscriptionsModule],
  controllers: [GoogleWebhookController],
  providers: [
    {
      provide: GOOGLE_PLAY_CLIENT,
      inject: [ENVIRONMENT],
      useFactory: (environment: Environment) =>
        createGooglePlayClient(environment.googlePlay),
    },
    GooglePurchaseService,
    GoogleWebhookService,
  ],
  exports: [GooglePurchaseService],
})
export class GoogleModule {}
