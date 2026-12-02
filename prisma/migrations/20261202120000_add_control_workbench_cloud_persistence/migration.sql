-- Create ControlWorkbenchState and ControlWorkbenchSnapshot for cross-device persistence
CREATE TABLE IF NOT EXISTS "ControlWorkbenchState" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "scopeKey" TEXT NOT NULL,
  "preset" TEXT NOT NULL DEFAULT 'classic',
  "objectId" TEXT,
  "taskId" TEXT,
  "odysseyLevelId" TEXT,
  "layoutConfig" JSONB NOT NULL DEFAULT '{}',
  "controllerDraft" JSONB NOT NULL DEFAULT '{}',
  "scenarioConfig" JSONB NOT NULL DEFAULT '{}',
  "lastRunSummary" JSONB,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ControlWorkbenchState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ControlWorkbenchState_userId_scopeKey_key" ON "ControlWorkbenchState"("userId", "scopeKey");
CREATE INDEX IF NOT EXISTS "ControlWorkbenchState_userId_updatedAt_idx" ON "ControlWorkbenchState"("userId", "updatedAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ControlWorkbenchState_userId_fkey'
  ) THEN
    ALTER TABLE "ControlWorkbenchState"
      ADD CONSTRAINT "ControlWorkbenchState_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "ControlWorkbenchSnapshot" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "scopeKey" TEXT NOT NULL,
  "preset" TEXT NOT NULL DEFAULT 'classic',
  "objectId" TEXT,
  "taskId" TEXT,
  "odysseyLevelId" TEXT,
  "controllerSpec" JSONB NOT NULL,
  "metricsSummary" JSONB NOT NULL DEFAULT '{}',
  "notes" TEXT,
  "pinned" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ControlWorkbenchSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ControlWorkbenchSnapshot_userId_scopeKey_createdAt_idx" ON "ControlWorkbenchSnapshot"("userId", "scopeKey", "createdAt");
CREATE INDEX IF NOT EXISTS "ControlWorkbenchSnapshot_userId_createdAt_idx" ON "ControlWorkbenchSnapshot"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ControlWorkbenchSnapshot_userId_fkey'
  ) THEN
    ALTER TABLE "ControlWorkbenchSnapshot"
      ADD CONSTRAINT "ControlWorkbenchSnapshot_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
