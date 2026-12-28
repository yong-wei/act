-- CreateTable
CREATE TABLE "ControlOdysseyProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "credits" INTEGER NOT NULL DEFAULT 0,
    "unlockedStructures" JSONB NOT NULL DEFAULT '["P"]',
    "hardwareLevels" JSONB NOT NULL DEFAULT '{"actuator":1,"sensor":1,"avionics":1}',
    "tierProgress" JSONB NOT NULL DEFAULT '{}',
    "legacyMigrationNotice" JSONB,
    "migratedFromLegacyAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ControlOdysseyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ControlOdysseyRun" (
    "id" TEXT NOT NULL,
    "simulationRunId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "odysseyRunId" TEXT NOT NULL,
    "levelId" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "difficultyScale" DOUBLE PRECISION NOT NULL,
    "seedVersion" INTEGER NOT NULL DEFAULT 2,
    "arenaAssigned" BOOLEAN NOT NULL DEFAULT false,
    "arenaTaskId" TEXT,
    "publicationId" TEXT,
    "arenaSubmissionId" TEXT,
    "arenaBridgeStatus" TEXT NOT NULL DEFAULT 'not_applicable',
    "completedAt" TIMESTAMP(3),
    "creditAppliedAt" TIMESTAMP(3),
    "leaseToken" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "controllerSummary" JSONB NOT NULL DEFAULT '{}',
    "officialMetrics" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ControlOdysseyRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ControlOdysseyProfile_userId_key" ON "ControlOdysseyProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ControlOdysseyRun_simulationRunId_key" ON "ControlOdysseyRun"("simulationRunId");

-- CreateIndex
CREATE UNIQUE INDEX "ControlOdysseyRun_userId_odysseyRunId_key" ON "ControlOdysseyRun"("userId", "odysseyRunId");

-- CreateIndex
CREATE INDEX "ControlOdysseyRun_arenaAssigned_levelId_userId_score_idx" ON "ControlOdysseyRun"("arenaAssigned", "levelId", "userId", "score" DESC);

-- CreateIndex
CREATE INDEX "ControlOdysseyRun_userId_arenaAssigned_levelId_tier_score_idx" ON "ControlOdysseyRun"("userId", "arenaAssigned", "levelId", "tier", "score" DESC);

-- CreateIndex
CREATE INDEX "ControlOdysseyRun_arenaTaskId_arenaSubmissionId_idx" ON "ControlOdysseyRun"("arenaTaskId", "arenaSubmissionId");

-- AddForeignKey
ALTER TABLE "ControlOdysseyProfile" ADD CONSTRAINT "ControlOdysseyProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ControlOdysseyRun" ADD CONSTRAINT "ControlOdysseyRun_simulationRunId_fkey" FOREIGN KEY ("simulationRunId") REFERENCES "SimulationRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ControlOdysseyRun" ADD CONSTRAINT "ControlOdysseyRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
