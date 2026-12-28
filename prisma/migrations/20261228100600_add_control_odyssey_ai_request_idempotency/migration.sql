-- CreateTable
CREATE TABLE "ControlOdysseyAiRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "levelId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_flight',
    "leaseToken" TEXT,
    "cost" INTEGER NOT NULL,
    "leaseExpiresAt" TIMESTAMP(3) NOT NULL,
    "responsePayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ControlOdysseyAiRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ControlOdysseyAiRequest_userId_requestId_key" ON "ControlOdysseyAiRequest"("userId", "requestId");

-- CreateIndex
CREATE INDEX "ControlOdysseyAiRequest_userId_levelId_status_idx" ON "ControlOdysseyAiRequest"("userId", "levelId", "status");

-- AddForeignKey
ALTER TABLE "ControlOdysseyAiRequest" ADD CONSTRAINT "ControlOdysseyAiRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
