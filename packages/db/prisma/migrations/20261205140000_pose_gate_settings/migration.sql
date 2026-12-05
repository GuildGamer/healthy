-- CreateTable
CREATE TABLE "pose_gate_settings" (
    "id" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "returnFraction" DOUBLE PRECISION NOT NULL,
    "returnConfirmFrames" INTEGER NOT NULL,
    "minRepIntervalMs" INTEGER NOT NULL,
    "enterThreshold" DOUBLE PRECISION NOT NULL,
    "exitThreshold" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pose_gate_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pose_gate_settings_metric_key" ON "pose_gate_settings"("metric");

-- Seed push-ups defaults (0.8 / 2 / 240 / 0.7 / 0.3)
INSERT INTO "pose_gate_settings" (
  "id",
  "metric",
  "returnFraction",
  "returnConfirmFrames",
  "minRepIntervalMs",
  "enterThreshold",
  "exitThreshold",
  "createdAt",
  "updatedAt"
) VALUES (
  'pose_gate_pushups_default',
  'pushups',
  0.8,
  2,
  240,
  0.7,
  0.3,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
