-- Extend LearningNote for unified classroom + interactive HTML handout notes
ALTER TABLE "LearningNote"
  ADD COLUMN IF NOT EXISTS "lessonId" TEXT,
  ADD COLUMN IF NOT EXISTS "sectionAnchor" TEXT,
  ADD COLUMN IF NOT EXISTS "blockId" TEXT,
  ADD COLUMN IF NOT EXISTS "stepId" TEXT,
  ADD COLUMN IF NOT EXISTS "sourceSurface" TEXT NOT NULL DEFAULT 'handout_reader',
  ADD COLUMN IF NOT EXISTS "sessionId" TEXT,
  ADD COLUMN IF NOT EXISTS "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "quoteText" TEXT,
  ADD COLUMN IF NOT EXISTS "quoteRangeJson" JSONB,
  ADD COLUMN IF NOT EXISTS "widgetSnapshotJson" JSONB;

CREATE INDEX IF NOT EXISTS "LearningNote_userId_lessonId_idx" ON "LearningNote"("userId", "lessonId");
CREATE INDEX IF NOT EXISTS "LearningNote_userId_lessonId_sectionAnchor_idx" ON "LearningNote"("userId", "lessonId", "sectionAnchor");
CREATE INDEX IF NOT EXISTS "LearningNote_userId_lessonId_stepId_idx" ON "LearningNote"("userId", "lessonId", "stepId");

-- Create HandoutReadingProgress for reading continuity, path advancement, and learner profile signals
CREATE TABLE IF NOT EXISTS "HandoutReadingProgress" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "lessonId" TEXT NOT NULL,
  "lastSectionAnchor" TEXT,
  "lastStepId" TEXT,
  "readSectionAnchors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "completedBlockIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "scrollPercent" INTEGER NOT NULL DEFAULT 0,
  "completionPercent" INTEGER NOT NULL DEFAULT 0,
  "activeReadSeconds" INTEGER NOT NULL DEFAULT 0,
  "popoverOpenCount" INTEGER NOT NULL DEFAULT 0,
  "labInteractCount" INTEGER NOT NULL DEFAULT 0,
  "quickCheckCompletedCount" INTEGER NOT NULL DEFAULT 0,
  "quickCheckCorrectCount" INTEGER NOT NULL DEFAULT 0,
  "lastPathId" TEXT,
  "lastNodeId" TEXT,
  "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HandoutReadingProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "HandoutReadingProgress_userId_lessonId_key" ON "HandoutReadingProgress"("userId", "lessonId");
CREATE INDEX IF NOT EXISTS "HandoutReadingProgress_userId_lastReadAt_idx" ON "HandoutReadingProgress"("userId", "lastReadAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'HandoutReadingProgress_userId_fkey'
  ) THEN
    ALTER TABLE "HandoutReadingProgress"
      ADD CONSTRAINT "HandoutReadingProgress_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
