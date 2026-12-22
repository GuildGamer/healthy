/**
 * Awards stickers from history with seenAt set, so nobody gets a stack of
 * announcements on update. Safe to re-run.
 *
 *   pnpm --filter @product/api exec tsx scripts/backfill-stickers.ts
 */
import '../src/load-env.js';
import { getPrisma } from '@product/db';
import { StickerAwardService } from '../src/modules/user/stickers/sticker-award.service.js';
import { StickerBackfillService } from '../src/modules/user/stickers/sticker-backfill.service.js';

async function main(): Promise<void> {
  const prisma = getPrisma();
  const awards = new StickerAwardService(prisma);
  const backfill = new StickerBackfillService(prisma, awards);

  try {
    const result = await backfill.backfillAll();
    console.log(`Backfilled stickers for ${result.users} members`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
