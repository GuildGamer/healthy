-- AlterTable
ALTER TABLE "push_devices" ADD COLUMN "installationId" TEXT;

-- CreateIndex
CREATE INDEX "push_devices_userId_installationId_idx" ON "push_devices"("userId", "installationId");
