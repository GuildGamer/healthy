-- Weekly streak: 3 active days in a Monday to Sunday week, with recoveries.

-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "bestStreakWeeks" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currentStreakWeeks" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "streakWeekKey" TEXT;

-- AlterTable
ALTER TABLE "challenge_enrollments" ADD COLUMN     "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "quietAskedAt" TIMESTAMP(3),
ADD COLUMN     "quietKeptAt" TIMESTAMP(3),
ADD COLUMN     "quietRemindedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "user_active_days" (
    "userId" TEXT NOT NULL,
    "dayKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_active_days_pkey" PRIMARY KEY ("userId","dayKey")
);

-- CreateTable
CREATE TABLE "streak_recoveries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekKey" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "usedDayKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "streak_recoveries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "streak_recoveries_userId_usedDayKey_idx" ON "streak_recoveries"("userId", "usedDayKey");

-- CreateIndex
CREATE UNIQUE INDEX "streak_recoveries_userId_weekKey_slot_key" ON "streak_recoveries"("userId", "weekKey", "slot");

-- AddForeignKey
ALTER TABLE "user_active_days" ADD CONSTRAINT "user_active_days_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "streak_recoveries" ADD CONSTRAINT "streak_recoveries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- An activity last added (or changed) long ago counts as left alone from then,
-- so reminders for it slow down as soon as this ships.
UPDATE "challenge_enrollments" SET "enrolledAt" = "updatedAt";

-- Backfill every day already moved, in each member's own zone. The live daily
-- run is laid out day by day as well, so nobody's run is shorter after this.
WITH "zones" AS (
    SELECT p."userId", COALESCE(z."name", 'UTC') AS "zone"
    FROM "user_profiles" p
    LEFT JOIN pg_timezone_names z ON z."name" = p."timeZone"
),
"moments" AS (
    SELECT "userId", "completedAt" AS "at"
    FROM "user_challenges"
    WHERE "status" = 'completed' AND "completedAt" IS NOT NULL
      AND ("completionOutcome" IS NULL OR "completionOutcome" = 'rewarded')
    UNION ALL
    SELECT "userId", COALESCE("endedAt", "createdAt") FROM "device_activity_logs"
    UNION ALL
    SELECT "userId", COALESCE("performedAt", "recordedAt") FROM "match_attempts"
),
"days" AS (
    SELECT m."userId",
           to_char((m."at" AT TIME ZONE 'UTC') AT TIME ZONE z."zone", 'YYYY-MM-DD') AS "dayKey"
    FROM "moments" m
    JOIN "zones" z ON z."userId" = m."userId"
    UNION
    SELECT p."userId", to_char(d, 'YYYY-MM-DD')
    FROM "user_profiles" p
    CROSS JOIN LATERAL generate_series(
        p."lastActiveDayKey"::date - (p."currentStreakDays" - 1),
        p."lastActiveDayKey"::date,
        interval '1 day'
    ) AS d
    WHERE p."lastActiveDayKey" IS NOT NULL AND p."currentStreakDays" > 0
)
INSERT INTO "user_active_days" ("userId", "dayKey")
SELECT "userId", "dayKey" FROM "days"
ON CONFLICT DO NOTHING;

-- Turn those days into runs of weeks with 3 or more active days.
WITH "weeks" AS (
    SELECT "userId", date_trunc('week', "dayKey"::date)::date AS "week"
    FROM "user_active_days"
    GROUP BY 1, 2
    HAVING COUNT(*) >= 3
),
"islands" AS (
    SELECT "userId", "week",
           "week" - (ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "week") * 7)::int AS "run"
    FROM "weeks"
),
"runs" AS (
    SELECT "userId", COUNT(*)::int AS "length", MAX("week") AS "lastWeek"
    FROM "islands"
    GROUP BY "userId", "run"
),
"latest" AS (
    SELECT DISTINCT ON ("userId") "userId", "length", "lastWeek"
    FROM "runs"
    ORDER BY "userId", "lastWeek" DESC
),
"best" AS (
    SELECT "userId", MAX("length") AS "length" FROM "runs" GROUP BY "userId"
)
UPDATE "user_profiles" p
SET "currentStreakWeeks" = l."length",
    "streakWeekKey" = to_char(l."lastWeek", 'YYYY-MM-DD'),
    "bestStreakWeeks" = b."length"
FROM "latest" l
JOIN "best" b ON b."userId" = l."userId"
WHERE p."userId" = l."userId";
