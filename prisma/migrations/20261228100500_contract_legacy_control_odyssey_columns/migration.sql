-- Fail-closed guard: block Contract if ANY legacy Control Odyssey profile or GAME log
-- has not been migrated into ControlOdysseyProfile / SimulationRun / ControlOdysseyRun / SimulationTrace.
-- On a clean empty database (zero legacy profiles and zero GAME logs), this passes cleanly.
DO $$
DECLARE
  unmigrated_profiles INTEGER := 0;
  unmigrated_logs INTEGER := 0;
  missing_trace_runs INTEGER := 0;
BEGIN
  IF to_regclass('"ControlOdysseyProfile"') IS NULL OR to_regclass('"ControlOdysseyRun"') IS NULL THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: Expand tables ControlOdysseyProfile/ControlOdysseyRun do not exist.';
  END IF;

  SELECT count(*) INTO unmigrated_profiles
  FROM "User" u
  LEFT JOIN "StudentProfile" sp ON sp."userId" = u."id"
  WHERE (
      (
        sp."id" IS NOT NULL
        AND (
          COALESCE(sp."controlCredits", 0) <> 0
          OR COALESCE(sp."controlUnlocks"::text, '[]') NOT IN ('[]', '["P"]')
          OR COALESCE(sp."controlOdysseyProgress"::text, '{}') <> '{}'
          OR COALESCE(sp."controlControllerLevels"::text, '{}') <> '{}'
        )
      )
      OR EXISTS (
        SELECT 1 FROM "SimulationLog" sl
        WHERE sl."userId" = u."id" AND sl."controlMode" = 'GAME'
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM "ControlOdysseyProfile" cop
      WHERE cop."userId" = u."id"
        AND cop."migratedFromLegacyAt" IS NOT NULL
    );

  IF unmigrated_profiles > 0 THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: % unmigrated legacy profile(s) exist. Run backfill-control-odyssey-convergence.ts --mode=apply and --mode=verify before Contract.', unmigrated_profiles;
  END IF;

  SELECT count(*) INTO unmigrated_logs
  FROM "SimulationLog" sl
  WHERE sl."controlMode" = 'GAME'
    AND NOT EXISTS (
      SELECT 1
      FROM "ControlOdysseyRun" cor
      JOIN "SimulationRun" sr ON sr."id" = cor."simulationRunId"
      JOIN "SimulationTrace" st ON st."runId" = sr."id" AND st."chunkIndex" = 0
      WHERE sr."sourceDomain" = 'control-odyssey'
        AND sr."summary"->>'legacySimulationLogId' = sl."id"
        AND cor."userId" = sl."userId"
        AND cor."score" = ROUND(COALESCE(sl."score", 0))::int
    );

  IF unmigrated_logs > 0 THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: % unmigrated SimulationLog(GAME) row(s) exist. Run backfill-control-odyssey-convergence.ts --mode=apply and --mode=verify before Contract.', unmigrated_logs;
  END IF;

  SELECT count(*) INTO missing_trace_runs
  FROM "ControlOdysseyRun" cor
  LEFT JOIN "SimulationTrace" st ON st."runId" = cor."simulationRunId" AND st."chunkIndex" = 0
  WHERE st."id" IS NULL;

  IF missing_trace_runs > 0 THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: % ControlOdysseyRun row(s) lack chunkIndex=0 SimulationTrace.', missing_trace_runs;
  END IF;
END $$;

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
