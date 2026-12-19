/**
 * Moves inline profile photos off the user row into object storage.
 * Safe to re-run: rows that already hold a URL are skipped.
 *
 *   pnpm --filter @product/api exec tsx scripts/backfill-profile-photos.ts --dry-run
 */
import { randomUUID } from 'node:crypto';
import '../src/load-env.js';
import { getPrisma } from '@product/db';
import { readEnvironment } from '../src/modules/shared-modules/config/environment.js';
import { createObjectStorage } from '../src/modules/shared-modules/storage/object-storage.js';
import {
  decodeProfilePhoto,
  extensionForMimeType,
} from '../src/modules/user/profile-photo/profile-photo-bytes.js';
import {
  profilePhotoObjectKey,
  profilePhotoPublicUrl,
} from '../src/modules/user/profile-photo/profile-photo-url.js';

const DATA_URI =
  /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/;

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const environment = readEnvironment();

  if (environment.storage.mode === 'disabled') {
    throw new Error('Object storage is required to backfill profile photos.');
  }

  const prisma = getPrisma();
  const storage = createObjectStorage(environment.storage);
  const users = await prisma.user.findMany({
    where: { image: { startsWith: 'data:' } },
    select: { id: true, image: true },
  });

  let moved = 0;
  let skipped = 0;

  for (const user of users) {
    const parsed = user.image ? DATA_URI.exec(user.image) : null;
    const mimeType = parsed?.[1] === 'image/png' ? 'image/png' : 'image/jpeg';
    const imageBase64 = parsed?.[2];
    const body = imageBase64 ? decodeProfilePhoto(imageBase64, mimeType) : null;

    if (!body) {
      skipped += 1;
      console.log(`Skipped ${user.id}: the stored photo is not a JPEG or PNG.`);
      continue;
    }

    if (dryRun) {
      moved += 1;
      continue;
    }

    const photoId = randomUUID();
    const extension = extensionForMimeType(mimeType);
    const key = profilePhotoObjectKey({ userId: user.id, photoId }, extension);
    await storage.put({ key, body, contentType: mimeType });

    const image = profilePhotoPublicUrl(environment.betterAuthUrl, user.id, photoId);
    const updated = await prisma.user.updateMany({
      where: { id: user.id, image: user.image },
      data: { image },
    });

    if (updated.count === 0) {
      await storage.delete(key);
      skipped += 1;
      continue;
    }

    moved += 1;
  }

  const verb = dryRun ? 'Would move' : 'Moved';
  console.log(`${verb} ${moved} profile photo(s). Skipped ${skipped}.`);
  await prisma.$disconnect();
}

void main();
