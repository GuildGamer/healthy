-- CreateEnum
CREATE TYPE "StickerAwardSourceKind" AS ENUM ('practice_set', 'challenge_set', 'match_attempt', 'match_settled', 'streak', 'deck_day');

-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN "pinnedStickerId" TEXT;

-- CreateTable
CREATE TABLE "sticker_awards" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stickerId" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 1,
    "firstEarnedAt" TIMESTAMP(3) NOT NULL,
    "lastEarnedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sticker_awards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sticker_award_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stickerId" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 0,
    "sourceKind" "StickerAwardSourceKind" NOT NULL,
    "sourceId" TEXT NOT NULL,
    "proofClipId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seenAt" TIMESTAMP(3),

    CONSTRAINT "sticker_award_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sticker_stats" (
    "id" TEXT NOT NULL,
    "stickerId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "holders" INTEGER NOT NULL,
    "activeMembers" INTEGER NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sticker_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sticker_awards_userId_idx" ON "sticker_awards"("userId");

-- CreateIndex
CREATE INDEX "sticker_awards_stickerId_level_idx" ON "sticker_awards"("stickerId", "level");

-- CreateIndex
CREATE UNIQUE INDEX "sticker_awards_userId_stickerId_key" ON "sticker_awards"("userId", "stickerId");

-- CreateIndex
CREATE INDEX "sticker_award_events_userId_seenAt_idx" ON "sticker_award_events"("userId", "seenAt");

-- CreateIndex
CREATE INDEX "sticker_award_events_proofClipId_idx" ON "sticker_award_events"("proofClipId");

-- CreateIndex
CREATE UNIQUE INDEX "sticker_award_events_userId_stickerId_level_sourceId_key" ON "sticker_award_events"("userId", "stickerId", "level", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "sticker_stats_stickerId_level_key" ON "sticker_stats"("stickerId", "level");

-- AddForeignKey
ALTER TABLE "sticker_awards" ADD CONSTRAINT "sticker_awards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sticker_award_events" ADD CONSTRAINT "sticker_award_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sticker_award_events" ADD CONSTRAINT "sticker_award_events_proofClipId_fkey" FOREIGN KEY ("proofClipId") REFERENCES "proof_clips"("id") ON DELETE SET NULL ON UPDATE CASCADE;
