import './load-env.js';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { readEnvironment } from './modules/shared-modules/config/environment.js';
import { corsAllowedOrigins, isCorsOriginAllowed } from './shared/http/cors-origins.js';

process.on('unhandledRejection', (reason: unknown) => {
  const message = reason instanceof Error ? reason.message : 'unknown rejection';
  // eslint-disable-next-line no-console
  console.error(`[unhandledRejection] ${message}`);
});

async function bootstrap(): Promise<void> {
  const environment = readEnvironment();
  const allowedOrigins = corsAllowedOrigins(environment);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.enableCors({
    origin: (origin, callback) => {
      callback(null, isCorsOriginAllowed(origin, allowedOrigins));
    },
    credentials: true,
  });

  // One hop (Render / AWS ALB) so request.ip is the client for rate limits.
  app.set('trust proxy', 1);

  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`API listening on http://0.0.0.0:${port}`);
}

void bootstrap();
