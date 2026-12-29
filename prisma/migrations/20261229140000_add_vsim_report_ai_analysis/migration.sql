-- CreateTable
CREATE TABLE "VirtualSimulationReportAiAnalysis" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "digestHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'fallback',
    "personaTag" TEXT NOT NULL,
    "overallComment" TEXT NOT NULL,
    "strengths" JSONB NOT NULL,
    "weaknesses" JSONB NOT NULL,
    "suggestions" JSONB NOT NULL,
    "aiRubricBreakdown" JSONB,
    "model" TEXT,
    "provider" TEXT,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VirtualSimulationReportAiAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VirtualSimulationReportAiAnalysis_reportId_key" ON "VirtualSimulationReportAiAnalysis"("reportId");

-- CreateIndex
CREATE INDEX "VirtualSimulationReportAiAnalysis_status_updatedAt_idx" ON "VirtualSimulationReportAiAnalysis"("status", "updatedAt");

-- AddForeignKey
ALTER TABLE "VirtualSimulationReportAiAnalysis" ADD CONSTRAINT "VirtualSimulationReportAiAnalysis_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "VirtualSimulationReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
