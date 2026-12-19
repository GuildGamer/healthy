import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client.js';

export * from './generated/client.js';

declare global {
  // eslint-disable-next-line no-var
  var __productPrisma: PrismaClient | undefined;
}

const DEFAULT_POOL_MAX = 10;
const CONNECTION_TIMEOUT_MS = 5_000;
const STATEMENT_TIMEOUT_MS = 15_000;

function poolMax(): number {
  const raw = process.env.DATABASE_POOL_MAX?.trim();
  if (!raw) {
    return DEFAULT_POOL_MAX;
  }

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`DATABASE_POOL_MAX must be a positive integer, got '${raw}'`);
  }

  return parsed;
}

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  const connectionString = databaseUrl ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to create a Prisma client');
  }

  const adapter = new PrismaPg({
    connectionString,
    max: poolMax(),
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    statement_timeout: STATEMENT_TIMEOUT_MS,
  });
  return new PrismaClient({ adapter });
}

/**
 * The app's one shared client, created on first use. Importing this package
 * for types or `Prisma.DbNull` must never need a database.
 */
export function getPrisma(): PrismaClient {
  globalThis.__productPrisma ??= createPrismaClient();
  return globalThis.__productPrisma;
}
