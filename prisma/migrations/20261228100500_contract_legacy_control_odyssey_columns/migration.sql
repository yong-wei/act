-- Delete migrated Control Odyssey GAME rows from SimulationLog before dropping legacy columns
DELETE FROM "SimulationLog" WHERE "controlMode" = 'GAME';

-- DropIndex
DROP INDEX IF EXISTS "SimulationLog_userId_odysseyRunId_key";

-- AlterTable
ALTER TABLE "SimulationLog"
DROP COLUMN IF EXISTS "odysseyRunId",
DROP COLUMN IF EXISTS "odysseyCompletedAt",
DROP COLUMN IF EXISTS "odysseyCreditAppliedAt",
DROP COLUMN IF EXISTS "odysseyOfficialMetrics",
DROP COLUMN IF EXISTS "odysseySubmissionId",
DROP COLUMN IF EXISTS "odysseyLeaseToken",
DROP COLUMN IF EXISTS "odysseyLeaseExpiresAt";

-- AlterTable
ALTER TABLE "StudentProfile"
DROP COLUMN IF EXISTS "controlCredits",
DROP COLUMN IF EXISTS "controlUnlocks",
DROP COLUMN IF EXISTS "controlOdysseyProgress",
DROP COLUMN IF EXISTS "controlControllerLevels";
