-- CreateEnum
CREATE TYPE "AuthTrack" AS ENUM ('CENTRAL_OIDC', 'LOCAL_CREDENTIALS');

-- CreateEnum
CREATE TYPE "ClassEnrollmentStatus" AS ENUM ('ACTIVE', 'TRANSFERRED', 'REMOVED', 'GRADUATED');

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "authTrack" "AuthTrack" NOT NULL DEFAULT 'LOCAL_CREDENTIALS',
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "User"
    ADD COLUMN "schoolId" TEXT,
    ADD COLUMN "loginName" TEXT,
    ADD COLUMN "authTrack" "AuthTrack" NOT NULL DEFAULT 'LOCAL_CREDENTIALS',
    ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Class"
    ADD COLUMN "schoolId" TEXT,
    ADD COLUMN "archivedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ClassEnrollmentWindow" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "schoolId" TEXT,
    "status" "ClassEnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "endedReason" TEXT,
    "endedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassEnrollmentWindow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentClassWindowSnapshot" (
    "id" TEXT NOT NULL,
    "enrollmentWindowId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "snapshotVersion" TEXT NOT NULL DEFAULT 'window-snapshot.v1',
    "overallScore" DOUBLE PRECISION,
    "overallLevel" TEXT,
    "dimensionScores" JSONB NOT NULL DEFAULT '{}',
    "evidenceSummary" JSONB NOT NULL DEFAULT '{}',
    "riskSummary" JSONB NOT NULL DEFAULT '[]',
    "trendDirection" TEXT,
    "studentSnapshotMeta" JSONB NOT NULL DEFAULT '{}',
    "inputDigest" TEXT NOT NULL,
    "frozenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentClassWindowSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IlabIdentityLink" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "ilabUsername" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "matchedSchoolId" TEXT,
    "claimedSchoolName" TEXT,
    "claimedName" TEXT,
    "claimedStudentNo" TEXT,
    "pairingMethod" TEXT NOT NULL,
    "pairedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IlabIdentityLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "School_code_key" ON "School"("code");

-- CreateIndex
CREATE UNIQUE INDEX "School_name_key" ON "School"("name");

-- CreateIndex
CREATE UNIQUE INDEX "School_prefix_key" ON "School"("prefix");

-- CreateIndex
CREATE UNIQUE INDEX "School_single_internal_key" ON "School"("isInternal") WHERE "isInternal" = true;

-- CreateIndex
CREATE INDEX "School_isActive_authTrack_idx" ON "School"("isActive", "authTrack");

-- CreateIndex
CREATE UNIQUE INDEX "User_loginName_key" ON "User"("loginName");

-- CreateIndex
CREATE UNIQUE INDEX "User_schoolId_employeeNumber_key" ON "User"("schoolId", "employeeNumber") WHERE "schoolId" IS NOT NULL AND "employeeNumber" IS NOT NULL AND btrim("employeeNumber") <> '';

-- CreateIndex
CREATE INDEX "User_schoolId_role_idx" ON "User"("schoolId", "role");

-- CreateIndex
CREATE INDEX "User_authTrack_idx" ON "User"("authTrack");

-- CreateIndex
CREATE INDEX "User_isActive_idx" ON "User"("isActive");

-- CreateIndex
CREATE INDEX "StudentProfile_studentNumber_idx" ON "StudentProfile"("studentNumber");

-- CreateIndex
CREATE INDEX "Class_schoolId_teacherId_idx" ON "Class"("schoolId", "teacherId");

-- CreateIndex
CREATE INDEX "ClassEnrollmentWindow_classId_status_joinedAt_idx" ON "ClassEnrollmentWindow"("classId", "status", "joinedAt");

-- CreateIndex
CREATE INDEX "ClassEnrollmentWindow_teacherId_classId_joinedAt_leftAt_idx" ON "ClassEnrollmentWindow"("teacherId", "classId", "joinedAt", "leftAt");

-- CreateIndex
CREATE INDEX "ClassEnrollmentWindow_studentUserId_status_joinedAt_idx" ON "ClassEnrollmentWindow"("studentUserId", "status", "joinedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClassEnrollmentWindow_active_class_student_key" ON "ClassEnrollmentWindow"("classId", "studentUserId") WHERE "status" = 'ACTIVE' AND "leftAt" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ClassEnrollmentWindow_single_active_student_key" ON "ClassEnrollmentWindow"("studentUserId") WHERE "status" = 'ACTIVE' AND "leftAt" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX "StudentClassWindowSnapshot_enrollmentWindowId_key" ON "StudentClassWindowSnapshot"("enrollmentWindowId");

-- CreateIndex
CREATE INDEX "StudentClassWindowSnapshot_classId_teacherId_windowEnd_idx" ON "StudentClassWindowSnapshot"("classId", "teacherId", "windowEnd");

-- CreateIndex
CREATE INDEX "StudentClassWindowSnapshot_studentUserId_windowEnd_idx" ON "StudentClassWindowSnapshot"("studentUserId", "windowEnd");

-- CreateIndex
CREATE UNIQUE INDEX "IlabIdentityLink_providerAccountId_key" ON "IlabIdentityLink"("providerAccountId");

-- CreateIndex
CREATE INDEX "IlabIdentityLink_userId_idx" ON "IlabIdentityLink"("userId");

-- CreateIndex
CREATE INDEX "IlabIdentityLink_claimedSchoolName_claimedName_claimedStude_idx" ON "IlabIdentityLink"("claimedSchoolName", "claimedName", "claimedStudentNo");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Class" ADD CONSTRAINT "Class_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassEnrollmentWindow" ADD CONSTRAINT "ClassEnrollmentWindow_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassEnrollmentWindow" ADD CONSTRAINT "ClassEnrollmentWindow_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassEnrollmentWindow" ADD CONSTRAINT "ClassEnrollmentWindow_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentClassWindowSnapshot" ADD CONSTRAINT "StudentClassWindowSnapshot_enrollmentWindowId_fkey" FOREIGN KEY ("enrollmentWindowId") REFERENCES "ClassEnrollmentWindow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentClassWindowSnapshot" ADD CONSTRAINT "StudentClassWindowSnapshot_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IlabIdentityLink" ADD CONSTRAINT "IlabIdentityLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
