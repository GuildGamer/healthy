-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE INDEX "user_profiles_reminderEnabled_timeZone_idx" ON "user_profiles"("reminderEnabled", "timeZone");

-- CreateIndex
CREATE INDEX "user_challenges_status_startedAt_idx" ON "user_challenges"("status", "startedAt");
