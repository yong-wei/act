-- Fail-closed guard: acquire exclusive table locks first to eliminate any concurrent write window
-- between verification and physical deletion, then prove exact source-to-target parity for every
-- legacy Control Odyssey profile and SimulationLog(GAME) row before deleting/dropping anything.
-- On a clean empty database (zero legacy profiles and zero GAME logs), this passes cleanly.
DO $$
DECLARE
  unmigrated_profiles INTEGER := 0;
  drifted_profiles INTEGER := 0;
  unmigrated_logs INTEGER := 0;
  missing_trace_runs INTEGER := 0;
BEGIN
  IF to_regclass('"ControlOdysseyProfile"') IS NULL OR to_regclass('"ControlOdysseyRun"') IS NULL THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: Expand tables ControlOdysseyProfile/ControlOdysseyRun do not exist.';
  END IF;

  -- Lock all source and target tables in deterministic order for the remainder of this transaction
  LOCK TABLE
    "StudentProfile",
    "SimulationLog",
    "ControlOdysseyProfile",
    "ControlOdysseyRun",
    "SimulationRun",
    "SimulationTrace"
    IN ACCESS EXCLUSIVE MODE;

  -- 1. Every user with legacy profile data or GAME logs must have a migrated ControlOdysseyProfile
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

  -- 2. Block Contract if any migrated legacy StudentProfile drifted after backfill
  --    (timestamp advanced, credits/refund diverged, unlocks missing, or tier progress regressed)
  WITH legacy_expected AS (
    SELECT
      sp."userId",
      sp."updatedAt" AS student_updated_at,
      COALESCE(sp."controlCredits", 0)
        + COALESCE((
          SELECT SUM(
            cfg.base_price * (POWER(2, LEAST(10, GREATEST(1, FLOOR((sp."controlControllerLevels"->>cfg.cid)::numeric))) - 1)::int - 1)
          )
          FROM (VALUES
            ('P', 200), ('PI', 600), ('PD', 600), ('PID', 1200),
            ('VFB', 800), ('FF', 800), ('SMITH', 900)
          ) AS cfg(cid, base_price)
          WHERE jsonb_typeof(sp."controlControllerLevels") = 'object'
            AND (sp."controlControllerLevels"->>cfg.cid) ~ '^[0-9]+(\.[0-9]+)?$'
            AND FLOOR((sp."controlControllerLevels"->>cfg.cid)::numeric) >= 2
        ), 0)::int AS expected_credits,
      COALESCE(sp."controlUnlocks", '["P"]'::jsonb) AS legacy_unlocks,
      COALESCE(sp."controlOdysseyProgress", '{}'::jsonb) AS legacy_progress
    FROM "StudentProfile" sp
    WHERE COALESCE(sp."controlCredits", 0) <> 0
       OR COALESCE(sp."controlUnlocks"::text, '[]') NOT IN ('[]', '["P"]')
       OR COALESCE(sp."controlOdysseyProgress"::text, '{}') <> '{}'
       OR COALESCE(sp."controlControllerLevels"::text, '{}') <> '{}'
       OR EXISTS (
         SELECT 1 FROM "SimulationLog" sl
         WHERE sl."userId" = sp."userId" AND sl."controlMode" = 'GAME'
       )
  )
  SELECT count(*) INTO drifted_profiles
  FROM legacy_expected le
  JOIN "ControlOdysseyProfile" cop ON cop."userId" = le."userId"
  WHERE cop."migratedFromLegacyAt" IS NULL
     OR le.student_updated_at > cop."migratedFromLegacyAt"
     OR cop."credits" IS DISTINCT FROM le.expected_credits
     OR (
       jsonb_typeof(le.legacy_unlocks) = 'array'
       AND EXISTS (
         SELECT 1
         FROM jsonb_array_elements_text(le.legacy_unlocks) AS u(code)
         WHERE u.code IN ('P', 'PI', 'PD', 'PID', 'VFB', 'FF', 'SMITH')
           AND NOT (cop."unlockedStructures" @> to_jsonb(u.code))
       )
     )
     OR (
       jsonb_typeof(le.legacy_progress) = 'object'
       AND EXISTS (
         SELECT 1
         FROM jsonb_each_text(le.legacy_progress) AS p(level_id, tier_val)
         WHERE p.tier_val IN ('bronze', 'silver', 'gold')
           AND (
             CASE cop."tierProgress"->>p.level_id
               WHEN 'gold' THEN 3
               WHEN 'silver' THEN 2
               WHEN 'bronze' THEN 1
               ELSE 0
             END
           ) < (
             CASE p.tier_val
               WHEN 'gold' THEN 3
               WHEN 'silver' THEN 2
               WHEN 'bronze' THEN 1
               ELSE 0
             END
           )
       )
     );

  IF drifted_profiles > 0 THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: % migrated profile(s) drifted from StudentProfile after backfill. Freeze legacy writers and re-run backfill-control-odyssey-convergence.ts --mode=apply and --mode=verify before Contract.', drifted_profiles;
  END IF;

  -- 3. Every SimulationLog(GAME) row must match its migrated ControlOdysseyRun + SimulationRun + chunkIndex=0 SimulationTrace
  --    across identity, official runId preservation, score, completion status, and Arena submission ID.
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
        AND (
          NULLIF(btrim(sl."odysseyRunId"), '') IS NULL
          OR cor."odysseyRunId" = btrim(sl."odysseyRunId")
        )
        AND (cor."completedAt" IS NOT NULL) = (
          sl."odysseyCompletedAt" IS NOT NULL
          OR (
            NULLIF(btrim(sl."odysseyRunId"), '') IS NULL
            AND NULLIF(btrim(sl."inputParams"->>'runId'), '') IS NULL
          )
        )
        AND cor."arenaSubmissionId" IS NOT DISTINCT FROM NULLIF(btrim(sl."odysseySubmissionId"), '')
        AND (
          CASE
            WHEN jsonb_typeof(sl."inputParams"->'inputTrace') = 'object'
              THEN (st."summaryMetrics"->'inputTrace') = (sl."inputParams"->'inputTrace')
            ELSE (st."summaryMetrics"->'inputTrace') IS NULL
              OR (st."summaryMetrics"->'inputTrace') = 'null'::jsonb
          END
        )
    );

  IF unmigrated_logs > 0 THEN
    RAISE EXCEPTION 'CONTROL_ODYSSEY_CONTRACT_BLOCKED: % unmigrated or drifted SimulationLog(GAME) row(s) exist. Freeze legacy writers and re-run backfill-control-odyssey-convergence.ts --mode=apply and --mode=verify before Contract.', unmigrated_logs;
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
