/**
 * Awards badges from history with seenAt set, so nobody gets a stack of
 * announcements on update. Safe to re-run.
 *
 *   pnpm --filter @product/api exec tsx scripts/backfill-badges.ts
 */
import '../src/load-env.js';
import { getPrisma } from '@product/db';
import { BadgeAwardService } from '../src/modules/user/badges/badge-award.service.js';
import { BadgeBackfillService } from '../src/modules/user/badges/badge-backfill.service.js';

async function main(): Promise<void> {
  const prisma = getPrisma();
  const awards = new BadgeAwardService(prisma);
  const backfill = new BadgeBackfillService(prisma, awards);

  try {
    const result = await backfill.backfillAll();
    console.log(`Backfilled badges for ${result.users} members`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
