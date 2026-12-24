-- Stickers are now called badges. Rename in place so every award, event and stat is kept.

-- Enum
ALTER TYPE "StickerAwardSourceKind" RENAME TO "BadgeAwardSourceKind";

-- Pinned badge on the profile
ALTER TABLE "user_profiles" RENAME COLUMN "pinnedStickerId" TO "pinnedBadgeId";

-- Tables
ALTER TABLE "sticker_awards" RENAME TO "badge_awards";
ALTER TABLE "sticker_award_events" RENAME TO "badge_award_events";
ALTER TABLE "sticker_stats" RENAME TO "badge_stats";

-- Columns
ALTER TABLE "badge_awards" RENAME COLUMN "stickerId" TO "badgeId";
ALTER TABLE "badge_award_events" RENAME COLUMN "stickerId" TO "badgeId";
ALTER TABLE "badge_stats" RENAME COLUMN "stickerId" TO "badgeId";

-- Primary keys
ALTER TABLE "badge_awards" RENAME CONSTRAINT "sticker_awards_pkey" TO "badge_awards_pkey";
ALTER TABLE "badge_award_events" RENAME CONSTRAINT "sticker_award_events_pkey" TO "badge_award_events_pkey";
ALTER TABLE "badge_stats" RENAME CONSTRAINT "sticker_stats_pkey" TO "badge_stats_pkey";

-- Indexes
ALTER INDEX "sticker_awards_userId_idx" RENAME TO "badge_awards_userId_idx";
ALTER INDEX "sticker_awards_stickerId_level_idx" RENAME TO "badge_awards_badgeId_level_idx";
ALTER INDEX "sticker_awards_userId_stickerId_key" RENAME TO "badge_awards_userId_badgeId_key";
ALTER INDEX "sticker_award_events_userId_seenAt_idx" RENAME TO "badge_award_events_userId_seenAt_idx";
ALTER INDEX "sticker_award_events_proofClipId_idx" RENAME TO "badge_award_events_proofClipId_idx";
ALTER INDEX "sticker_award_events_userId_stickerId_level_sourceId_key" RENAME TO "badge_award_events_userId_badgeId_level_sourceId_key";
ALTER INDEX "sticker_stats_stickerId_level_key" RENAME TO "badge_stats_badgeId_level_key";

-- Foreign keys
ALTER TABLE "badge_awards" RENAME CONSTRAINT "sticker_awards_userId_fkey" TO "badge_awards_userId_fkey";
ALTER TABLE "badge_award_events" RENAME CONSTRAINT "sticker_award_events_userId_fkey" TO "badge_award_events_userId_fkey";
ALTER TABLE "badge_award_events" RENAME CONSTRAINT "sticker_award_events_proofClipId_fkey" TO "badge_award_events_proofClipId_fkey";
