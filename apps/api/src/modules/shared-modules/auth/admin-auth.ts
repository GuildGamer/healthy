import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { getPrisma } from '@product/db';
import { readEnvironment } from '../config/environment.js';

const prisma = getPrisma();

const environment = readEnvironment();
const baseURL = environment.betterAuthUrl;
const secret = environment.betterAuthSecret;
const adminAppUrl = environment.adminAppUrl;

/**
 * Operator identity. Own tables, cookie prefix, and path so a member
 * session can never satisfy an admin route.
 */
export const adminAuth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret,
  baseURL,
  basePath: '/admin/auth',
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
  },
  user: {
    modelName: 'adminUser',
    additionalFields: {
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  session: {
    modelName: 'adminSession',
    cookieCache: {
      enabled: true,
    },
  },
  account: {
    modelName: 'adminAccount',
  },
  verification: {
    modelName: 'adminVerification',
  },
  advanced: {
    cookiePrefix: 'admin',
  },
  trustedOrigins: [adminAppUrl, 'http://localhost:3000', 'http://localhost:3001'],
});

export type AdminAuth = typeof adminAuth;
