import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { emailOTP } from 'better-auth/plugins';
import { getPrisma } from '@product/db';
import { readEnvironment } from '../config/environment.js';
import { createMailer } from '../mail/index.js';
import { localDevOtp } from './password-reset-otp.js';

const prisma = getPrisma();

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
const secret = process.env.BETTER_AUTH_SECRET ?? 'dev-only-change-me-before-production';
const environment = readEnvironment();
const mailer = createMailer(environment.mail);
const pinnedOtp = localDevOtp(environment.isLocal);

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
  },
  plugins: [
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
          void mailer.sendPasswordResetOtp({ to: email, otp });
          return;
        }

        if (type === 'email-verification') {
          void mailer.sendEmailVerificationOtp({ to: email, otp });
          return;
        }

        if (type === 'change-email') {
          void mailer.sendChangeEmailOtp({ to: email, otp });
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
