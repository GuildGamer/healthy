import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { emailOTP } from 'better-auth/plugins';
import { getPrisma } from '@product/db';
import { readEnvironment } from '../config/environment.js';
import { createMailer } from '../mail/index.js';
import {
  consumeReleasedOAuthState,
  currentOAuthCallbackHold,
  MOBILE_OAUTH_ERROR_URL,
  oauthCallbackStatePlugin,
  shouldHoldOAuthStateDelete,
} from './oauth-callback-state.js';
import { localDevOtp } from './password-reset-otp.js';
import { sendInBackground } from './send-in-background.js';

const prisma = getPrisma();

const environment = readEnvironment();
const baseURL = environment.betterAuthUrl;
const secret = environment.betterAuthSecret;
const mailer = createMailer(environment.mail);
const pinnedOtp = localDevOtp(environment.isLocal);

const SESSION_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 30;
const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24;
const SESSION_COOKIE_CACHE_MAX_AGE_SECONDS = 5 * 60;

/** Empty / `0` placeholders keep boot working until OAuth credentials are set. */
function readOptionalCredential(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === '0') {
    return '';
  }
  return trimmed;
}

const googleClientId = readOptionalCredential(process.env.GOOGLE_CLIENT_ID);
const googleClientSecret = readOptionalCredential(process.env.GOOGLE_CLIENT_SECRET);

/**
 * Bundle ID of the iOS app that issues Sign in with Apple identity tokens.
 * Must match the binary (and ASC App ID). Same env as Apple IAP verification.
 */
const appleAppBundleId =
  readOptionalCredential(process.env.APPLE_BUNDLE_ID) || 'com.healthyapp.app';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret,
  baseURL,
  // iOS drops the state cookie set while redirecting to Google. The single-use
  // verification row is still required, so a missing cookie is not a mismatch.
  account: {
    skipStateCookieCheck: true,
  },
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: SESSION_EXPIRES_IN_SECONDS,
    updateAge: SESSION_UPDATE_AGE_SECONDS,
    cookieCache: {
      enabled: true,
      maxAge: SESSION_COOKIE_CACHE_MAX_AGE_SECONDS,
    },
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: 'select_account',
    },
    // Native iOS uses idToken; audience is the App ID (bundle), not a Service ID.
    // clientSecret is only required for the web OAuth redirect path we do not use.
    apple: {
      clientId: appleAppBundleId,
      clientSecret: '',
      appBundleIdentifier: appleAppBundleId,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await prisma.userProfile.upsert({
            where: { userId: user.id },
            create: { userId: user.id },
            update: {},
          });
          // Fire-and-forget: sign-up must not wait on analytics.
          void prisma.analyticsEvent
            .create({
              data: {
                name: 'sign_up_completed',
                userId: user.id,
                properties: {},
                emitter: 'server',
              },
            })
            .catch(() => undefined);
        },
      },
    },
    session: {
      create: {
        after: async (_session, context) => {
          if (!context) {
            return;
          }

          await consumeReleasedOAuthState((identifier) =>
            context.context.internalAdapter.deleteVerificationByIdentifier(
              identifier,
            ),
          );
        },
      },
    },
    verification: {
      delete: {
        before: async (verification) => {
          if (
            shouldHoldOAuthStateDelete(
              verification.identifier,
              currentOAuthCallbackHold(),
            )
          ) {
            return false;
          }
        },
      },
    },
  },
  onAPIError: {
    errorURL: MOBILE_OAUTH_ERROR_URL,
  },
  plugins: [
    oauthCallbackStatePlugin(),
    expo(),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      disableSignUp: true,
      sendVerificationOnSignUp: false,
      changeEmail: { enabled: true },
      ...(pinnedOtp ? { generateOTP: () => pinnedOtp } : {}),
      async sendVerificationOTP({ email, otp, type }) {
        // Fire-and-forget so the response time does not leak whether the
        // address is registered. Delivery errors stay on the server.
        if (type === 'forget-password') {
          sendInBackground('otp-mail', mailer.sendPasswordResetOtp({ to: email, otp }));
          return;
        }

        if (type === 'email-verification') {
          sendInBackground(
            'otp-mail',
            mailer.sendEmailVerificationOtp({ to: email, otp }),
          );
          return;
        }

        if (type === 'change-email') {
          sendInBackground('otp-mail', mailer.sendChangeEmailOtp({ to: email, otp }));
        }
      },
    }),
  ],
  trustedOrigins: [
    'http://localhost:3000',
    'http://localhost:8081',
    'http://localhost:4321',
    'healthy://',
    'exp://*',
    'https://appleid.apple.com',
  ],
});

export type Auth = typeof auth;
