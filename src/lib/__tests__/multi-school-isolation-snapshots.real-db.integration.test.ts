import 'dotenv/config';

import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Pool } from 'pg';
import { AuthTrack, ClassEnrollmentStatus, KnowledgeNodeType, LearningStatus, Prisma, ProgressStatus, UserRole } from '@prisma/client';

vi.mock('server-only', () => ({}));

import { prisma } from '@/lib/prisma';
import { createPrismaClient } from '@/lib/prisma-client';
import {
  buildLoginName,
  hasMutualPrefixConflict,
  normalizeSchoolPrefix,
  SchoolIdentityError,
} from '@/lib/school-identity';
import {
  ClassEnrollmentWindowError,
  openClassEnrollmentWindow,
  resolveTeacherClassStudentWindow,
} from '@/lib/class-enrollment-window';
import { buildWindowedLearnerPortraitReadModel } from '@/lib/data-governance/cumulative-portrait-read-model';
import { readTeacherStudentEvidencePort, viewerFromSession } from '@/features/learning-record/consumers/public-api';
import { createTeacherDefaultClassService } from '@/lib/teacher-default-class-service';
import {
  ACCOUNT_SOURCE_ILAB,
  ACCOUNT_SOURCE_PLATFORM,
  ensureIlabPlatformUser,
  IlabPairingConflictError,
} from '@/features/ilab/adapters/ilab-account-service';
import {
  BackfillInvariantError,
  runSchoolIsolationAndSnapshotBackfill,
} from '../../../scripts/db/backfill-school-isolation-and-snapshots';
import {
  PORTRAIT_V2_CALCULATION_VERSION,
  createPortraitV2Payload,
} from '@/lib/data-governance/portrait-v2-model';
import { PORTRAIT_V2_DIMENSIONS } from '@/lib/data-governance/kaq-objective-taxonomy';

const baseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const enabled = Boolean(baseUrl);
const schemaName = `multi_school_it_${process.pid}_${randomBytes(4).toString('hex')}`;

let originalDatabaseUrl: string | undefined;
let adminUrl = '';

function assertSafeTempSchema(name: string) {
  if (!/^multi_school_it_\d+_[a-f0-9]{8}$/.test(name)) {
    throw new Error(`unsafe-temp-schema:${name}`);
  }
}

type FakeDimensionInput = Parameters<typeof createPortraitV2Payload>[0]['dimensions'][number];

function makeFakeGlobalPortraitDimensions(score: number, asOfIso: string): FakeDimensionInput[] {
  return PORTRAIT_V2_DIMENSIONS.map(({ id }) => ({
    id,
    score,
    confidence: 0.9,
    trend: 'stable',
    freshness: { state: 'current', asOf: asOfIso, evidenceAgeDays: 0 },
    evidenceSummary: { totalCount: 1, sourceFamilyCounts: { LearningFact: 1 } },
    lastPositiveEvidenceAt: asOfIso,
    lastNegativeEvidenceAt: null,
    rationale: 'Governed evidence supports the current score.',
    limitations: [],
    sourceLineage: [{ kind: 'evidence-family', ref: 'LearningFact', privacyScope: 'student-visible' }],
    calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
  }));
}

describe.runIf(enabled)('multi-school isolation, enrollment windows & iLab pairing (real PostgreSQL)', () => {
  beforeAll(async () => {
    assertSafeTempSchema(schemaName);
    originalDatabaseUrl = process.env.DATABASE_URL;
    const admin = new URL(baseUrl!);
    admin.searchParams.delete('schema');
    adminUrl = admin.toString();

    const scoped = new URL(adminUrl);
    scoped.searchParams.set('schema', schemaName);
    const scopedUrl = scoped.toString();

    const pool = new Pool({ connectionString: adminUrl });
    try {
      await pool.query(`CREATE SCHEMA "${schemaName}"`);
      process.env.DATABASE_URL = scopedUrl;
      execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: scopedUrl },
        stdio: 'pipe',
      });
    } catch (error) {
      await pool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      throw error;
    } finally {
      await pool.end();
    }
  }, 120_000);

  afterAll(async () => {
    await prisma.$disconnect();
    if (originalDatabaseUrl !== undefined) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    if (!adminUrl) return;
    assertSafeTempSchema(schemaName);
    const pool = new Pool({ connectionString: adminUrl });
    try {
      await pool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    } finally {
      await pool.end();
    }
  });

  it('AC1: enforces school prefix rules (no underscore, no overlap) and isolates identical studentNumber across schools', async () => {
    expect(() => normalizeSchoolPrefix('hd_1')).toThrowError(SchoolIdentityError);
    expect(() => buildLoginName('hd_1', '20240001')).toThrowError(SchoolIdentityError);
    expect(() => buildLoginName('hd', '2024_0001')).toThrowError(SchoolIdentityError);
    expect(hasMutualPrefixConflict('hd2', ['hd', 'zk'])).toBe('hd');
    expect(hasMutualPrefixConflict('h', ['hd'])).toBe('hd');
    expect(hasMutualPrefixConflict('zk', ['hd'])).toBeNull();

    const internalSchool = await prisma.school.create({
      data: {
        code: 'just',
        name: '江苏科技大学',
        prefix: 'just',
        authTrack: AuthTrack.CENTRAL_OIDC,
        isInternal: true,
      },
    });
    expect(internalSchool.isInternal).toBe(true);

    // Partial unique index School_single_internal_key enforces at most one internal school
    await expect(
      prisma.school.create({
        data: {
          code: 'just2',
          name: '重复内部校',
          prefix: 'justb',
          authTrack: AuthTrack.CENTRAL_OIDC,
          isInternal: true,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });

    const schoolHd = await prisma.school.create({
      data: {
        code: 'hd',
        name: '河海测试大学',
        prefix: normalizeSchoolPrefix('HD'),
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        isInternal: false,
      },
    });
    const schoolZk = await prisma.school.create({
      data: {
        code: 'zk',
        name: '中科测试大学',
        prefix: normalizeSchoolPrefix('zk'),
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        isInternal: false,
      },
    });

    const loginHd = buildLoginName(schoolHd.prefix, '20240001');
    const loginZk = buildLoginName(schoolZk.prefix, '20240001');
    expect(loginHd).toBe('hd20240001');
    expect(loginZk).toBe('zk20240001');
    expect(loginHd).not.toContain('_');
    expect(loginZk).not.toContain('_');

    const studentHd = await prisma.user.create({
      data: {
        name: '河海张同学',
        role: UserRole.STUDENT,
        schoolId: schoolHd.id,
        loginName: loginHd,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        profile: { create: { studentNumber: '20240001' } },
      },
      include: { profile: true },
    });
    const studentZk = await prisma.user.create({
      data: {
        name: '中科李同学',
        role: UserRole.STUDENT,
        schoolId: schoolZk.id,
        loginName: loginZk,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        profile: { create: { studentNumber: '20240001' } },
      },
      include: { profile: true },
    });

    expect(studentHd.id).not.toBe(studentZk.id);
    expect(studentHd.loginName).toBe('hd20240001');
    expect(studentZk.loginName).toBe('zk20240001');
    expect(studentHd.profile?.studentNumber).toBe('20240001');
    expect(studentZk.profile?.studentNumber).toBe('20240001');
  });

  it('AC4: enforces single active window constraint, freezes [t1, t2] snapshot on transfer/archive, and prevents cross-window leaks', async () => {
    const school = await prisma.school.findUniqueOrThrow({ where: { code: 'hd' } });

    const teacherA = await prisma.user.create({
      data: {
        name: '教师A',
        role: UserRole.TEACHER,
        schoolId: school.id,
        loginName: 'hdta01',
        employeeNumber: 'ta01',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
      },
    });
    const teacherB = await prisma.user.create({
      data: {
        name: '教师B',
        role: UserRole.TEACHER,
        schoolId: school.id,
        loginName: 'hdtb01',
        employeeNumber: 'tb01',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
      },
    });

    const student1 = await prisma.user.create({
      data: {
        name: '转班同学',
        role: UserRole.STUDENT,
        schoolId: school.id,
        loginName: 'hd20240101',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        profile: { create: { studentNumber: '20240101' } },
      },
    });
    const student2 = await prisma.user.create({
      data: {
        name: '结课同学',
        role: UserRole.STUDENT,
        schoolId: school.id,
        loginName: 'hd20240102',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        profile: { create: { studentNumber: '20240102' } },
      },
    });

    const classA = await prisma.class.create({
      data: { name: '控制一班', code: 'CLS_A1', teacherId: teacherA.id, schoolId: school.id },
    });
    const classA2 = await prisma.class.create({
      data: { name: '控制归档班', code: 'CLS_A2', teacherId: teacherA.id, schoolId: school.id },
    });
    const classB = await prisma.class.create({
      data: { name: '控制二班', code: 'CLS_B1', teacherId: teacherB.id, schoolId: school.id },
    });

    const planA = await prisma.lessonPlan.create({
      data: { title: '教案A', authorId: teacherA.id },
    });
    const planB = await prisma.lessonPlan.create({
      data: { title: '教案B', authorId: teacherB.id },
    });
    const sessionA = await prisma.classSession.create({
      data: { joinCode: 'JNA001', planId: planA.id, teacherId: teacherA.id, classId: classA.id },
    });
    const sessionB = await prisma.classSession.create({
      data: { joinCode: 'JNB001', planId: planB.id, teacherId: teacherB.id, classId: classB.id },
    });
    const node = await prisma.knowledgeNode.create({
      data: { name: '根轨迹', nodeType: KnowledgeNodeType.THEORY, description: '根轨迹基础' },
    });
    const mission = await prisma.mission.create({
      data: { title: '航向控制任务' },
    });

    const t1 = new Date('2026-09-01T00:00:00.000Z');
    const t1Activity = new Date('2026-09-10T08:00:00.000Z');
    const t2 = new Date('2026-10-01T00:00:00.000Z');
    const t2Activity = new Date('2026-10-10T08:00:00.000Z');

    await prisma.$transaction(async (tx) => {
      await openClassEnrollmentWindow(tx, {
        classData: classA,
        studentUserId: student1.id,
        now: t1,
      });
      await openClassEnrollmentWindow(tx, {
        classData: classA2,
        studentUserId: student2.id,
        now: t1,
      });
    });

    // Partial unique index ClassEnrollmentWindow_single_active_student_key forbids two concurrent ACTIVE windows
    await expect(
      prisma.classEnrollmentWindow.create({
        data: {
          classId: classB.id,
          studentUserId: student1.id,
          teacherId: teacherB.id,
          schoolId: school.id,
          status: ClassEnrollmentStatus.ACTIVE,
          joinedAt: t1Activity,
          leftAt: null,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });

    // Service-level cross-teacher stealing is rejected with 409
    await expect(
      prisma.$transaction((tx) =>
        openClassEnrollmentWindow(tx, {
          classData: classB,
          studentUserId: student1.id,
          allowCrossTeacherTransfer: false,
          now: t1Activity,
        }),
      ),
    ).rejects.toBeInstanceOf(ClassEnrollmentWindowError);

    // Record Student 1 activity during Teacher A's window [t1, t2]
    const factA = await prisma.learningFact.create({
      data: {
        userId: student1.id,
        factType: 'question',
        sessionId: sessionA.id,
        startedAt: t1Activity,
        outcome: 'success',
        score: 92,
        competencyContribution: { controlModelingRepresentation: 0.9 },
        sourceEventId: 'evt-realdb-a1',
        sourceLogId: 'log-realdb-a1',
        contextJson: {
          classId: classA.id,
          evidenceGovernance: {
            profileWeight: 1,
            skipProfileContribution: false,
            policyReason: 'rich_objective_evidence',
          },
        },
      },
    });
    await prisma.studentStepResponse.create({
      data: {
        userId: student1.id,
        sessionId: sessionA.id,
        stepId: 'step-01',
        submittedAt: new Date('2026-09-10T08:05:00.000Z'),
        responseData: { answer: 'A-window' },
      },
    });
    await prisma.knowledgeProgress.create({
      data: {
        userId: student1.id,
        nodeId: node.id,
        status: LearningStatus.IN_PROGRESS,
        progress: 40,
        timeSpent: 180,
        lastVisited: new Date('2026-09-10T08:10:00.000Z'),
      },
    });
    await prisma.userProgress.create({
      data: {
        userId: student1.id,
        missionId: mission.id,
        status: ProgressStatus.IN_PROGRESS,
        bestScore: 90,
        attempts: 1,
        updatedAt: new Date('2026-09-10T08:15:00.000Z'),
      },
    });
    const riskA = await prisma.studentRiskFlag.create({
      data: {
        userId: student1.id,
        flagType: 'stagnation',
        severity: 'medium',
        description: 'A窗滞留风险',
        evidenceJson: { factId: factA.id },
        triggeredAt: new Date('2026-09-10T08:20:00.000Z'),
        evidenceObservedAt: t1Activity,
        isResolved: false,
      },
    });
    await prisma.virtualSimulationReport.create({
      data: {
        userId: student1.id,
        clientRef: 'vsim-realdb-a1',
        experimentKey: 'cruise-control',
        classId: classA.id,
        title: 'A班仿真报告',
        score: 91,
        maxScore: 100,
        reportHtml: '<p>Class A Report</p>',
        stepScores: {},
        createdAt: new Date('2026-09-10T08:25:00.000Z'),
      },
    });

    // Record Student 2 activity in Class A2 before archival
    await prisma.learningFact.create({
      data: {
        userId: student2.id,
        factType: 'question',
        startedAt: t1Activity,
        outcome: 'success',
        score: 88,
        competencyContribution: { controlModelingRepresentation: 0.85 },
        sourceEventId: 'evt-realdb-a2',
        sourceLogId: 'log-realdb-a2',
        contextJson: {
          classId: classA2.id,
          evidenceGovernance: {
            profileWeight: 1,
            skipProfileContribution: false,
            policyReason: 'rich_objective_evidence',
          },
        },
      },
    });

    // Student 1 transfers to Class B at t2; Student 2's Class A2 is archived
    await prisma.$transaction(async (tx) => {
      await openClassEnrollmentWindow(tx, {
        classData: classB,
        studentUserId: student1.id,
        allowCrossTeacherTransfer: true,
        endedReason: 'student-transfer',
        endedById: student1.id,
        now: t2,
      });
    });

    const classService = createTeacherDefaultClassService(prisma);
    await classService.archiveClass(teacherA.id, classA2.id);

    // Deleting a class with historical windows/snapshots must fail
    await expect(classService.deleteClass(teacherA.id, classA2.id)).rejects.toMatchObject({
      code: 'class-has-history',
    });

    // Student 1 records new activity in Class B [t2, t3] AND mutates shared mutable tables
    await prisma.learningFact.create({
      data: {
        userId: student1.id,
        factType: 'question',
        sessionId: sessionB.id,
        startedAt: t2Activity,
        outcome: 'partial',
        score: 48,
        competencyContribution: { controlModelingRepresentation: 0.2 },
        sourceEventId: 'evt-realdb-b1',
        sourceLogId: 'log-realdb-b1',
        contextJson: {
          classId: classB.id,
          evidenceGovernance: {
            profileWeight: 1,
            skipProfileContribution: false,
            policyReason: 'rich_objective_evidence',
          },
        },
      },
    });
    await prisma.studentStepResponse.create({
      data: {
        userId: student1.id,
        sessionId: sessionB.id,
        stepId: 'step-02',
        submittedAt: new Date('2026-10-10T08:05:00.000Z'),
        responseData: { answer: 'B-window' },
      },
    });
    await prisma.knowledgeProgress.update({
      where: { userId_nodeId: { userId: student1.id, nodeId: node.id } },
      data: {
        status: LearningStatus.COMPLETED,
        progress: 100,
        timeSpent: 600,
        lastVisited: t2Activity,
        completedAt: t2Activity,
      },
    });
    await prisma.userProgress.update({
      where: { userId_missionId: { userId: student1.id, missionId: mission.id } },
      data: {
        status: ProgressStatus.COMPLETED,
        bestScore: 55,
        attempts: 3,
        completedAt: t2Activity,
      },
    });
    await prisma.studentRiskFlag.update({
      where: { id: riskA.id },
      data: { isResolved: true, resolvedAt: t2Activity },
    });
    await prisma.studentRiskFlag.create({
      data: {
        userId: student1.id,
        flagType: 'constraint',
        severity: 'high',
        description: 'B窗约束风险',
        evidenceJson: {},
        triggeredAt: t2Activity,
        evidenceObservedAt: t2Activity,
        isResolved: false,
      },
    });
    await prisma.virtualSimulationReport.create({
      data: {
        userId: student1.id,
        clientRef: 'vsim-realdb-b1',
        experimentKey: 'cruise-control',
        classId: classB.id,
        title: 'B班仿真报告',
        score: 52,
        maxScore: 100,
        reportHtml: '<p>Class B Report</p>',
        stepScores: {},
        createdAt: new Date('2026-10-10T08:25:00.000Z'),
      },
    });

    // Also populate global LearnerPortraitCurrentState (e.g. mixed score 68) to prove Teacher B never reads it directly
    // Use SET LOCAL search_path so unqualified table lookups inside PL/pgSQL validation triggers resolve to our isolated schema
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL search_path TO "${schemaName}"`);
      const existingFence = await tx.cumulativePortraitCutoverFence.findUnique({
        where: { id: 'global' },
      });
      const nextFence = (existingFence?.fence ?? BigInt(0)) + BigInt(1);
      const learnerGen = (existingFence?.learnerGeneration ?? BigInt(0)) + BigInt(1);
      const classGen = (existingFence?.classGeneration ?? BigInt(0)) + BigInt(1);
      const queueGen = (existingFence?.queueGeneration ?? BigInt(0)) + BigInt(1);
      const classMatVersion = existingFence?.classMaterializationVersion ?? 'class-competency.cumulative.v1';

      const migrationRun = await tx.cumulativePortraitMigrationRun.create({
        data: {
          id: 'mig-run-realdb-1',
          mode: 'APPLY',
          status: 'COMPLETED',
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          classMaterializationVersion: classMatVersion,
          learnerGeneration: learnerGen,
          classGeneration: classGen,
          queueGeneration: queueGen,
          cutoverFence: nextFence,
          inputDigest: 'mig-run-digest-1',
          startedAt: t2Activity,
          completedAt: t2Activity,
        },
      });
      await tx.cumulativePortraitCutoverFence.upsert({
        where: { id: 'global' },
        create: {
          id: 'global',
          fence: nextFence,
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          learnerGeneration: learnerGen,
          classMaterializationVersion: classMatVersion,
          classGeneration: classGen,
          queueGeneration: queueGen,
          activeMigrationRunId: migrationRun.id,
          advancedAt: t2Activity,
        },
        update: {
          fence: nextFence,
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          learnerGeneration: learnerGen,
          classMaterializationVersion: classMatVersion,
          classGeneration: classGen,
          queueGeneration: queueGen,
          activeMigrationRunId: migrationRun.id,
          advancedAt: t2Activity,
        },
      });
      const fakePayload = createPortraitV2Payload({
        userId: student1.id,
        generatedAt: t2Activity.toISOString(),
        now: t2Activity,
        dimensions: makeFakeGlobalPortraitDimensions(68, t2Activity.toISOString()),
        derivation: { kind: 'native', limitations: [] },
      });
      const globalSnapshot = await tx.studentPortraitV2Snapshot.create({
        data: {
          userId: student1.id,
          snapshotAt: t2Activity,
          payloadVersion: fakePayload.payloadVersion,
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          migrationVersion: 'v2-cumulative',
          derivationKind: 'cumulative',
          payload: fakePayload as unknown as Prisma.InputJsonValue,
        },
      });
      const globalStateVersion = await tx.learnerPortraitStateVersion.create({
        data: {
          userId: student1.id,
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          generation: learnerGen,
          queueGeneration: queueGen,
          stateWatermark: BigInt(2),
          taskInputDigest: '',
          stateKind: 'SNAPSHOT',
          snapshotId: globalSnapshot.id,
          overallScore: 68,
          dimensionCoverage: {
            evidencedDimensionIds: PORTRAIT_V2_DIMENSIONS.map((d) => d.id),
            missingDimensionIds: [],
          },
          evidenceAsOf: t2Activity,
          confidence: 0.9,
          lastTrend: 'stable',
          lastRisk: [],
          availabilityReason: 'available',
          generatedAt: t2Activity,
          cutoverFence: nextFence,
          migrationRunId: migrationRun.id,
        },
      });
      await tx.learnerPortraitCurrentState.create({
        data: {
          userId: student1.id,
          stateVersionId: globalStateVersion.id,
          calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
          generation: learnerGen,
          queueGeneration: queueGen,
          stateWatermark: BigInt(2),
          taskInputDigest: '',
          cutoverFence: nextFence,
        },
      });
    });

    // Verify Teacher A historical window for Student 1
    const resA = await resolveTeacherClassStudentWindow(prisma, {
      actorId: teacherA.id,
      actorRole: 'TEACHER',
      classId: classA.id,
      studentId: student1.id,
    });
    expect(resA.ok).toBe(true);
    if (!resA.ok) throw new Error('expected ok');
    expect(resA.accessMode).toBe('HISTORICAL');
    expect(resA.window?.status).toBe('TRANSFERRED');
    expect(resA.snapshot).not.toBeNull();
    expect(resA.snapshot?.evidenceSummary).toMatchObject({
      factCount: 1,
      stepResponseCount: 1,
      reportCount: 1,
      knowledgeProgressCount: 1,
      missionProgressCount: 1,
      riskFlagCount: 1,
    });
    const metaA = resA.snapshot?.studentSnapshotMeta as Record<string, any>;
    expect(metaA.knowledgeProgressSnapshot[0]).toMatchObject({ progress: 40, status: 'IN_PROGRESS' });
    expect(metaA.missionProgressSnapshot[0]).toMatchObject({ bestScore: 90, attempts: 1 });
    expect(metaA.riskFlagsSnapshot).toHaveLength(1);
    expect(metaA.riskFlagsSnapshot[0]).toMatchObject({ flagType: 'stagnation', isResolved: false });

    const portA = await readTeacherStudentEvidencePort({
      db: prisma,
      viewer: viewerFromSession({ user: { id: teacherA.id, role: 'TEACHER' } }, [classA.id]),
      classId: classA.id,
      studentId: student1.id,
    });
    const windowedA = await buildWindowedLearnerPortraitReadModel(prisma, {
      studentUserId: student1.id,
      classId: classA.id,
      windowStart: resA.windowStart,
      windowEnd: resA.windowEnd,
      consumer: 'reviewer',
    });
    expect(portA.student.portrait.overallScore).toBeCloseTo(windowedA.overallScore ?? -1, 5);
    expect(portA.student.portrait.overallScore).not.toBe(68);
    expect((portA.student.portrait.overallScore ?? 0)).toBeGreaterThan(70);

    // Verify Teacher A archived Class A2 snapshot for Student 2
    const resA2 = await resolveTeacherClassStudentWindow(prisma, {
      actorId: teacherA.id,
      actorRole: 'TEACHER',
      classId: classA2.id,
      studentId: student2.id,
    });
    expect(resA2.ok).toBe(true);
    if (resA2.ok) {
      expect(resA2.accessMode).toBe('HISTORICAL');
      expect(resA2.window?.status).toBe('GRADUATED');
      expect(resA2.snapshot).not.toBeNull();
    }

    // Verify Teacher B active window for Student 1 sees ONLY [t2, now] and never global 68 or Teacher A's 92
    const resB = await resolveTeacherClassStudentWindow(prisma, {
      actorId: teacherB.id,
      actorRole: 'TEACHER',
      classId: classB.id,
      studentId: student1.id,
    });
    expect(resB.ok).toBe(true);
    if (!resB.ok) throw new Error('expected ok');
    expect(resB.accessMode).toBe('ACTIVE');
    expect(resB.windowStart.toISOString()).toBe(t2.toISOString());

    const portB = await readTeacherStudentEvidencePort({
      db: prisma,
      viewer: viewerFromSession({ user: { id: teacherB.id, role: 'TEACHER' } }, [classB.id]),
      classId: classB.id,
      studentId: student1.id,
    });
    const windowedB = await buildWindowedLearnerPortraitReadModel(prisma, {
      studentUserId: student1.id,
      classId: classB.id,
      windowStart: resB.windowStart,
      windowEnd: new Date(),
      consumer: 'reviewer',
    });
    expect(portB.student.portrait.overallScore).toBeCloseTo(windowedB.overallScore ?? -1, 5);
    expect(portB.student.portrait.overallScore).not.toBe(68);
    expect(portB.student.portrait.overallScore).not.toBeCloseTo(portA.student.portrait.overallScore ?? -1, 1);

    // Cross-teacher access checks fail with 403
    const crossAtoB = await resolveTeacherClassStudentWindow(prisma, {
      actorId: teacherA.id,
      actorRole: 'TEACHER',
      classId: classB.id,
      studentId: student1.id,
    });
    expect(crossAtoB).toEqual({ ok: false, status: 403, error: '权限不足' });

    const crossBtoA = await resolveTeacherClassStudentWindow(prisma, {
      actorId: teacherB.id,
      actorRole: 'TEACHER',
      classId: classA.id,
      studentId: student1.id,
    });
    expect(crossBtoA).toEqual({ ok: false, status: 403, error: '权限不足' });
  });

  it('AC7: pairs iLab-X visit by (school + name + studentNumber), rejects conflicting iLab binding, and supports independent enrollment', async () => {
    const school = await prisma.school.findUniqueOrThrow({ where: { code: 'hd' } });
    const classB = await prisma.class.findUniqueOrThrow({ where: { code: 'CLS_B1' } });

    // Seed an existing external student enrolled in Class B (or unassigned)
    const existingStudent = await prisma.user.create({
      data: {
        name: '林海航',
        role: UserRole.STUDENT,
        schoolId: school.id,
        loginName: 'hd20249901',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        passwordHash: 'preserved-bcrypt-hash',
        profile: {
          create: {
            studentNumber: '20249901',
            classId: classB.id,
            className: classB.name,
          },
        },
      },
    });
    await prisma.classEnrollmentWindow.create({
      data: {
        classId: classB.id,
        studentUserId: existingStudent.id,
        teacherId: classB.teacherId,
        schoolId: school.id,
        status: ClassEnrollmentStatus.ACTIVE,
      },
    });

    // 1. Matched (school + name + studentNumber) binds existing User without altering source/track/credentials/class
    const paired = await ensureIlabPlatformUser({
      appId: 'app-realdb',
      fromTicket: true,
      token: {
        accessToken: 'tok-paired-1',
        username: 'ilab_user_01',
        displayName: '林海航',
        expiresAtMs: Date.now() + 3_600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_user_01',
          displayName: '林海航',
          school: '河海测试大学',
          studentNumber: '20249901',
          rawAttributes: {},
        },
      },
    });

    expect(paired.created).toBe(false);
    expect(paired.pairingMethod).toBe('school-name-student-match');
    expect(paired.user.id).toBe(existingStudent.id);

    const reloadedExisting = await prisma.user.findUniqueOrThrow({
      where: { id: existingStudent.id },
      include: {
        accounts: true,
        ilabIdentityLinks: true,
        profile: true,
      },
    });
    expect(reloadedExisting.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(reloadedExisting.authTrack).toBe(AuthTrack.LOCAL_CREDENTIALS);
    expect(reloadedExisting.loginName).toBe('hd20249901');
    expect(reloadedExisting.passwordHash).toBe('preserved-bcrypt-hash');
    expect(reloadedExisting.profile?.classId).toBe(classB.id);
    expect(reloadedExisting.accounts.some((a) => a.provider === 'ilab-x' && a.providerAccountId === 'app-realdb:ilab_user_01')).toBe(true);
    expect(reloadedExisting.ilabIdentityLinks[0]?.pairingMethod).toBe('school-name-student-match');

    // 2. Conflicting second ilab username for the same (school + name + studentNumber) fails closed
    await expect(
      ensureIlabPlatformUser({
        appId: 'app-realdb',
        fromTicket: true,
        token: {
          accessToken: 'tok-conflict-2',
          username: 'ilab_user_02',
          displayName: '林海航',
          expiresAtMs: Date.now() + 3_600_000,
          bypass: false,
          profileClaims: {
            username: 'ilab_user_02',
            displayName: '林海航',
            school: '河海测试大学',
            studentNumber: '20249901',
            rawAttributes: {},
          },
        },
      }),
    ).rejects.toBeInstanceOf(IlabPairingConflictError);

    // 3. Unmatched student creates independent ILAB user and can enroll via openClassEnrollmentWindow
    const independent = await ensureIlabPlatformUser({
      appId: 'app-realdb',
      fromTicket: true,
      token: {
        accessToken: 'tok-ind-1',
        username: 'ilab_ind_01',
        displayName: '陈海涛',
        expiresAtMs: Date.now() + 3_600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_ind_01',
          displayName: '陈海涛',
          school: '未入驻测试学院',
          studentNumber: '20248888',
          rawAttributes: {},
        },
      },
    });

    expect(independent.created).toBe(true);
    expect(independent.pairingMethod).toBe('independent-created');
    expect(independent.user.id).not.toBe(existingStudent.id);
    expect(independent.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);

    const enrolled = await prisma.$transaction((tx) =>
      openClassEnrollmentWindow(tx, {
        classData: classB,
        studentUserId: independent.user.id,
      }),
    );
    expect(enrolled.status).toBe('opened');
    expect(enrolled.window?.status).toBe(ClassEnrollmentStatus.ACTIVE);

    const indProfile = await prisma.studentProfile.findUnique({
      where: { userId: independent.user.id },
    });
    expect(indProfile?.classId).toBe(classB.id);
  });

  it('AC4 (Round 1 backfill hardening): preserves unmapped local authTrack, historical windows, archived classes, full snapshots, and fails closed on duplicate employeeNumber', async () => {
    // 1. Seed legacy unmapped teacher & student + archived class + historical Class A -> Class B progression
    const legacyTeacher = await prisma.user.create({
      data: {
        name: '存量本地教师',
        email: 'legacy-bf-t@just.edu.cn',
        role: UserRole.TEACHER,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        employeeNumber: 'T90001',
        passwordHash: 'legacy-local-hash',
      },
    });
    const blankEmpUser = await prisma.user.create({
      data: {
        name: '空白工号教师',
        email: 'legacy-bf-blank@just.edu.cn',
        role: UserRole.TEACHER,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        employeeNumber: '   ',
        passwordHash: 'legacy-local-hash',
        loginName: 'justblankt01',
      },
    });

    const classOld = await prisma.class.create({
      data: {
        name: '历史旧班A',
        code: 'BFCLSA',
        teacherId: legacyTeacher.id,
        isActive: true,
        createdAt: new Date('2026-01-02T00:00:00Z'),
      },
    });
    const classNew = await prisma.class.create({
      data: {
        name: '当前新班B',
        code: 'BFCLSB',
        teacherId: legacyTeacher.id,
        isActive: true,
        createdAt: new Date('2026-01-10T00:00:00Z'),
      },
    });
    const classArchived = await prisma.class.create({
      data: {
        name: '已归档老班C',
        code: 'BFCLSC',
        teacherId: legacyTeacher.id,
        isActive: false,
        createdAt: new Date('2025-09-01T00:00:00Z'),
        archivedAt: new Date('2025-12-31T23:59:59Z'),
        // 模拟归档后发生元数据改名/学校回填导致 updatedAt 远晚于 archivedAt（Kimi P1-1 & Astra P1-2）
        updatedAt: new Date('2026-02-01T00:00:00Z'),
      },
    });

    const movedStudent = await prisma.user.create({
      data: {
        name: '转班存量生',
        email: 'legacy-bf-stu1@just.edu.cn',
        role: UserRole.STUDENT,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        passwordHash: 'legacy-local-hash',
        profile: {
          create: {
            studentNumber: '20239001',
            classId: classNew.id,
            className: classNew.name,
            techScore: 81,
            ethicsScore: 93,
            createdAt: new Date('2026-01-01T00:00:00Z'),
          },
        },
      },
    });
    const archivedStudent = await prisma.user.create({
      data: {
        name: '已归档班学生',
        email: 'legacy-bf-stu2@just.edu.cn',
        role: UserRole.STUDENT,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        passwordHash: 'legacy-local-hash',
        profile: {
          create: {
            studentNumber: '20239002',
            classId: classArchived.id,
            className: classArchived.name,
            techScore: 77,
            ethicsScore: 95,
            createdAt: new Date('2025-09-02T00:00:00Z'),
          },
        },
      },
    });

    const oldPlan = await prisma.lessonPlan.create({
      data: {
        title: '历史回填教案',
        authorId: legacyTeacher.id,
      },
    });
    const oldSession = await prisma.classSession.create({
      data: {
        planId: oldPlan.id,
        teacherId: legacyTeacher.id,
        classId: classOld.id,
        joinCode: 'BFSES1',
        status: 'FINISHED',
        startTime: new Date('2026-01-05T08:00:00Z'),
        endTime: new Date('2026-01-05T10:00:00Z'),
      },
    });
    const newSession = await prisma.classSession.create({
      data: {
        planId: oldPlan.id,
        teacherId: legacyTeacher.id,
        classId: classNew.id,
        joinCode: 'BFSES2',
        status: 'FINISHED',
        startTime: new Date('2026-01-11T08:00:00Z'),
        endTime: new Date('2026-01-11T10:00:00Z'),
      },
    });
    await prisma.studentState.create({
      data: {
        sessionId: oldSession.id,
        userId: movedStudent.id,
        data: {},
        submittedAt: new Date('2026-01-05T09:30:00Z'),
      },
    });
    await prisma.studentState.create({
      data: {
        sessionId: newSession.id,
        userId: movedStudent.id,
        data: {},
        submittedAt: new Date('2026-01-11T09:30:00Z'),
      },
    });
    // A班旧报告在学生转入B班后被教师修改（updatedAt = Jan 15）：绝不得将A班窗口延展到 Jan 15（Astra P1-1）
    await prisma.virtualSimulationReport.create({
      data: {
        userId: movedStudent.id,
        clientRef: 'bf-old-report-1',
        experimentKey: 'destroyer-course',
        classId: classOld.id,
        title: 'A班历史报告',
        score: 80,
        maxScore: 100,
        reportHtml: '<p>A</p>',
        stepScores: {},
        createdAt: new Date('2026-01-05T09:00:00Z'),
        updatedAt: new Date('2026-01-15T12:00:00Z'),
      },
    });
    // 历史独立 iLab 账号 session_state 无 explicitNameVerified 标记，回填时 claimedName 必须为 null（Astra P0-3）
    const legacyIlabNoExplicitName = await prisma.user.create({
      data: {
        name: 'ilab_fallback_u',
        role: UserRole.STUDENT,
        accountSource: ACCOUNT_SOURCE_ILAB,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        accounts: {
          create: {
            type: 'oauth',
            provider: 'ilab-x',
            providerAccountId: 'appbf:ilab_fallback_u',
            session_state: JSON.stringify({
              username: 'ilab_fallback_u',
              displayName: 'ilab_fallback_u',
              school: '江苏科技大学',
              studentNumber: '20239999',
            }),
          },
        },
      },
    });

    // Apply backfill and verify
    const applied = await runSchoolIsolationAndSnapshotBackfill(prisma, 'apply');
    expect(applied.status).toBe('ok');
    expect(applied.summary.blankEmployeeNumbersCleaned).toBeGreaterThanOrEqual(1);
    expect(applied.summary.overlappingHistoricalSkipped).toBe(0);

    // P0-3: Legacy iLab session_state without explicitNameVerified produces null claimedName
    const backfilledLink = await prisma.ilabIdentityLink.findUniqueOrThrow({
      where: { providerAccountId: 'appbf:ilab_fallback_u' },
    });
    expect(backfilledLink.userId).toBe(legacyIlabNoExplicitName.id);
    expect(backfilledLink.claimedName).toBeNull();

    // P0-1: Unmapped local users keep LOCAL_CREDENTIALS
    const reloadedTeacher = await prisma.user.findUniqueOrThrow({ where: { id: legacyTeacher.id } });
    expect(reloadedTeacher.authTrack).toBe(AuthTrack.LOCAL_CREDENTIALS);
    expect(reloadedTeacher.loginName).toBe('justt90001');
    const reloadedBlank = await prisma.user.findUniqueOrThrow({ where: { id: blankEmpUser.id } });
    expect(reloadedBlank.employeeNumber).toBeNull();

    // P1-1 & P1-3: Historical Class A window ends on Jan 5 (NOT extended to Jan 15 by report.updatedAt!),
    // snapshot does NOT copy live StudentProfile scores (81/93), and Class B starts <= Jan 11
    const movedWindows = await prisma.classEnrollmentWindow.findMany({
      where: { studentUserId: movedStudent.id },
      include: { snapshot: true },
      orderBy: { joinedAt: 'asc' },
    });
    expect(movedWindows).toHaveLength(2);
    expect(movedWindows[0]?.classId).toBe(classOld.id);
    expect(movedWindows[0]?.status).toBe(ClassEnrollmentStatus.TRANSFERRED);
    expect(movedWindows[0]!.leftAt!.getTime()).toBeLessThanOrEqual(new Date('2026-01-05T10:00:00Z').getTime());
    expect(movedWindows[0]?.snapshot).toBeTruthy();
    expect((movedWindows[0]?.snapshot?.evidenceSummary as Record<string, unknown>)?.factCount).toBeTypeOf('number');
    const movedSnapMeta = movedWindows[0]?.snapshot?.studentSnapshotMeta as Record<string, unknown>;
    expect(movedSnapMeta?.techScore).toBeNull();
    expect(movedSnapMeta?.ethicsScore).toBeNull();
    expect(movedSnapMeta?.snapshotSchemaVersion).toBe(2);
    expect(movedWindows[1]?.classId).toBe(classNew.id);
    expect(movedWindows[1]?.status).toBe(ClassEnrollmentStatus.ACTIVE);
    expect(movedWindows[1]!.joinedAt.getTime()).toBeGreaterThanOrEqual(new Date('2026-01-10T00:00:00Z').getTime());
    expect(movedWindows[1]!.joinedAt.getTime()).toBeLessThanOrEqual(new Date('2026-01-11T08:00:00Z').getTime());

    // P1-2 & Kimi P1-1: Archived class ends strictly at archivedAt (Dec 31), NOT extended to updatedAt (Feb 1)
    const archivedWindows = await prisma.classEnrollmentWindow.findMany({
      where: { studentUserId: archivedStudent.id },
      include: { snapshot: true },
    });
    expect(archivedWindows).toHaveLength(1);
    expect(archivedWindows[0]?.status).toBe(ClassEnrollmentStatus.GRADUATED);
    expect(archivedWindows[0]?.leftAt?.toISOString()).toBe('2025-12-31T23:59:59.000Z');
    expect(archivedWindows[0]?.snapshot).toBeTruthy();
    const archivedProfileAfter = await prisma.studentProfile.findUniqueOrThrow({ where: { userId: archivedStudent.id } });
    expect(archivedProfileAfter.classId).toBeNull();

    // Verify invariants all 0 & idempotent second apply
    const verified = await runSchoolIsolationAndSnapshotBackfill(prisma, 'verify');
    expect(verified.status).toBe('ok');
    expect(Object.values(verified.invariants).every((v) => v === 0)).toBe(true);

    // P0-1 cross-collision preflight: student with studentNumber '100' (candidate 'just100') vs teacher with legacy employeeNumber 'just100'
    const shadowStu = await prisma.user.create({
      data: {
        name: '遮蔽学生',
        role: UserRole.STUDENT,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        passwordHash: 'h',
        profile: { create: { studentNumber: '100' } },
      },
    });
    const shadowTeacher = await prisma.user.create({
      data: {
        name: '被遮蔽教师',
        role: UserRole.TEACHER,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        employeeNumber: 'just100',
        passwordHash: 'h',
      },
    });
    const dryShadow = await runSchoolIsolationAndSnapshotBackfill(prisma, 'dry-run');
    expect(dryShadow.status).toBe('violation');
    expect(dryShadow.summary.loginNameCollisions.some((c) => c.reason === 'collides-with-other-user-legacy-identifier')).toBe(true);
    await expect(runSchoolIsolationAndSnapshotBackfill(prisma, 'apply')).rejects.toBeInstanceOf(BackfillInvariantError);
    await prisma.user.deleteMany({ where: { id: { in: [shadowStu.id, shadowTeacher.id] } } });

    // P0-2: Duplicate employeeNumber on un-assigned legacy users fails closed in dry-run & apply
    const dup1 = await prisma.user.create({
      data: {
        name: '重复工号甲',
        email: 'dup-emp-1@just.edu.cn',
        role: UserRole.TEACHER,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        employeeNumber: 'DUP888',
      },
    });
    const dup2 = await prisma.user.create({
      data: {
        name: '重复工号乙',
        email: 'dup-emp-2@just.edu.cn',
        role: UserRole.TEACHER,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        employeeNumber: 'DUP888',
      },
    });
    const dryDup = await runSchoolIsolationAndSnapshotBackfill(prisma, 'dry-run');
    expect(dryDup.status).toBe('violation');
    expect(dryDup.summary.duplicateEmployeeNumbers.length).toBeGreaterThanOrEqual(1);
    await expect(runSchoolIsolationAndSnapshotBackfill(prisma, 'apply')).rejects.toBeInstanceOf(BackfillInvariantError);

    // Clean up duplicate fixtures so schema stays clean
    await prisma.user.deleteMany({ where: { id: { in: [dup1.id, dup2.id] } } });
  });

  it('AC4 (Round 2 real-PG concurrency): concurrent enrollment and archive across two PostgreSQL connections leave zero orphan ACTIVE windows', async () => {
    const db2 = createPrismaClient();
    try {
      const school = await prisma.school.findFirstOrThrow({ where: { isInternal: true } });
      const teacher = await prisma.user.create({
        data: {
          name: '并发测试教师',
          role: UserRole.TEACHER,
          schoolId: school.id,
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
      });
      const cls = await prisma.class.create({
        data: {
          name: '并发归档测试班',
          code: 'CONC01',
          teacherId: teacher.id,
          schoolId: school.id,
          isActive: true,
        },
      });
      const student = await prisma.user.create({
        data: {
          name: '并发入班学生',
          role: UserRole.STUDENT,
          schoolId: school.id,
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
      });

      // Connection 1 starts enrolling student and holds the class advisory lock briefly before committing;
      // Connection 2 concurrently triggers archiveClass while Connection 1 holds the lock.
      let releaseEnroll!: () => void;
      const enrollAcquired = new Promise<void>((resolve) => {
        releaseEnroll = resolve;
      });
      let notifyLockHeld!: () => void;
      const lockHeld = new Promise<void>((resolve) => {
        notifyLockHeld = resolve;
      });

      const enrollPromise = prisma.$transaction(async (tx) => {
        await openClassEnrollmentWindow(tx, {
          classData: { id: cls.id, name: cls.name, teacherId: teacher.id, schoolId: school.id },
          studentUserId: student.id,
        });
        notifyLockHeld();
        await enrollAcquired;
      });

      await lockHeld;
      const classService2 = createTeacherDefaultClassService(db2);
      const archivePromise = classService2.archiveClass(teacher.id, cls.id);

      // Wait briefly so archivePromise blocks on class-session-binding:<classId>, then let enroll commit first
      await new Promise((resolve) => setTimeout(resolve, 120));
      releaseEnroll();

      await Promise.all([enrollPromise, archivePromise]);

      // Archive must have seen the just-committed ACTIVE window and closed + frozen it (0 remaining ACTIVE windows!)
      const remainingActive = await prisma.classEnrollmentWindow.count({
        where: { classId: cls.id, status: ClassEnrollmentStatus.ACTIVE, leftAt: null },
      });
      expect(remainingActive).toBe(0);

      const closedWindow = await prisma.classEnrollmentWindow.findFirst({
        where: { classId: cls.id, studentUserId: student.id },
        include: { snapshot: true },
      });
      expect(closedWindow?.status).toBe(ClassEnrollmentStatus.GRADUATED);
      expect(closedWindow?.leftAt).not.toBeNull();
      expect(closedWindow?.snapshot).toBeTruthy();

      const profileAfter = await prisma.studentProfile.findUnique({ where: { userId: student.id } });
      expect(profileAfter?.classId).toBeNull();

      // P1-R2: Concurrent cross-class transfer (Class A -> Class B) vs Class A archive across two real PG connections:
      // Must NOT overwrite TRANSFERRED -> GRADUATED or produce overlapping windows!
      const clsA = await prisma.class.create({
        data: { name: '并发转出源班A', code: 'CONCA1', teacherId: teacher.id, schoolId: school.id, isActive: true },
      });
      const clsB = await prisma.class.create({
        data: { name: '并发转入目标班B', code: 'CONCB1', teacherId: teacher.id, schoolId: school.id, isActive: true },
      });
      const transferStu = await prisma.user.create({
        data: { name: '并发转班生', role: UserRole.STUDENT, schoolId: school.id, authTrack: AuthTrack.LOCAL_CREDENTIALS },
      });
      await prisma.$transaction(async (tx) => {
        await openClassEnrollmentWindow(tx, {
          classData: { id: clsA.id, name: clsA.name, teacherId: teacher.id, schoolId: school.id },
          studentUserId: transferStu.id,
        });
      });

      let releaseTransfer!: () => void;
      const transferReadyToCommit = new Promise<void>((resolve) => {
        releaseTransfer = resolve;
      });
      let notifyTransferLocked!: () => void;
      const transferLocked = new Promise<void>((resolve) => {
        notifyTransferLocked = resolve;
      });

      const transferPromise = prisma.$transaction(async (tx) => {
        await openClassEnrollmentWindow(tx, {
          classData: { id: clsB.id, name: clsB.name, teacherId: teacher.id, schoolId: school.id },
          studentUserId: transferStu.id,
          allowSameTeacherTransfer: true,
        });
        notifyTransferLocked();
        await transferReadyToCommit;
      });

      await transferLocked;
      const archiveClsAPromise = classService2.archiveClass(teacher.id, clsA.id);
      await new Promise((resolve) => setTimeout(resolve, 120));
      releaseTransfer();

      await Promise.all([transferPromise, archiveClsAPromise]);

      const winA = await prisma.classEnrollmentWindow.findFirstOrThrow({
        where: { classId: clsA.id, studentUserId: transferStu.id },
        include: { snapshot: true },
      });
      const winB = await prisma.classEnrollmentWindow.findFirstOrThrow({
        where: { classId: clsB.id, studentUserId: transferStu.id },
      });
      expect(winA.status).toBe(ClassEnrollmentStatus.TRANSFERRED);
      expect(winB.status).toBe(ClassEnrollmentStatus.ACTIVE);
      expect(winA.leftAt!.getTime()).toBeLessThanOrEqual(winB.joinedAt.getTime());
      expect(winA.snapshot?.windowStart.getTime()).toBe(winA.joinedAt.getTime());
      expect(winA.snapshot?.windowEnd.getTime()).toBe(winA.leftAt!.getTime());
    } finally {
      await db2.$disconnect();
    }
  });
});
