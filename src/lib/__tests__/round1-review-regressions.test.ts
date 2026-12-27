import { NextRequest } from 'next/server';
import { AuthTrack, ClassEnrollmentStatus, UserRole } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  ClassEnrollmentWindowError,
  listClassWindowRoster,
  openClassEnrollmentWindow,
} from '@/lib/class-enrollment-window';

describe('Round 1 review regressions (P0/P1/P2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('P1-3: historical roster never falls back to live StudentProfile techScore/ethicsScore', async () => {
    const mockDb = {
      classEnrollmentWindow: {
        findMany: vi.fn(async () => [
          {
            id: 'win-hist-placeholder',
            classId: 'cls-a',
            studentUserId: 'stu-1',
            teacherId: 't-a',
            schoolId: 'school-1',
            status: ClassEnrollmentStatus.GRADUATED,
            joinedAt: new Date('2026-01-05T00:00:00Z'),
            leftAt: new Date('2026-01-20T00:00:00Z'),
            snapshot: {
              id: 'snap-1',
              enrollmentWindowId: 'win-hist-placeholder',
              classId: 'cls-a',
              teacherId: 't-a',
              studentUserId: 'stu-1',
              windowStart: new Date('2026-01-05T00:00:00Z'),
              windowEnd: new Date('2026-01-20T00:00:00Z'),
              snapshotVersion: 'window-snapshot.v1',
              overallScore: null,
              overallLevel: null,
              dimensionScores: {},
              evidenceSummary: { backfilledFromHistoricalSessions: true },
              riskSummary: [],
              trendDirection: null,
              studentSnapshotMeta: { name: '张三', studentNumber: '2024001' },
              inputDigest: 'digest',
              frozenAt: new Date('2026-01-20T00:00:00Z'),
            },
            student: {
              id: 'stu-1',
              name: '张三',
              email: 's1@example.test',
              profile: {
                studentNumber: '2024001',
                techScore: 95,
                ethicsScore: 88,
              },
            },
          },
        ]),
      },
      studentProfile: { findMany: vi.fn(async () => []) },
    };

    const roster = await listClassWindowRoster(mockDb, 'cls-a', { includeHistorical: true });
    expect(roster).toHaveLength(1);
    expect(roster[0]?.accessMode).toBe('HISTORICAL');
    expect(roster[0]?.techScore).toBeNull();
    expect(roster[0]?.ethicsScore).toBeNull();
  });

  it('P1-4: openClassEnrollmentWindow re-verifies class.isActive under class lock inside transaction', async () => {
    const executedLocks: string[] = [];
    const mockTx = {
      $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
        executedLocks.push(`${strings.join('?')}:${values.map(String).join(',')}`);
        return 0;
      }),
      class: {
        findUnique: vi.fn(async () => ({
          id: 'cls-archived',
          name: '已归档班',
          teacherId: 't-a',
          schoolId: 'school-1',
          isActive: false,
        })),
      },
      user: {
        findUnique: vi.fn(async () => ({
          id: 'stu-1',
          schoolId: 'school-1',
          role: UserRole.STUDENT,
        })),
      },
      classEnrollmentWindow: {
        findMany: vi.fn(async () => []),
        create: vi.fn(),
      },
      studentProfile: {
        upsert: vi.fn(),
      },
    };

    await expect(
      openClassEnrollmentWindow(mockTx as never, {
        classData: {
          id: 'cls-archived',
          name: '已归档班',
          teacherId: 't-a',
          schoolId: 'school-1',
        },
        studentUserId: 'stu-1',
      }),
    ).rejects.toSatisfy((error: unknown) => {
      expect(error).toBeInstanceOf(ClassEnrollmentWindowError);
      expect((error as ClassEnrollmentWindowError).code).toBe('class-archived');
      expect((error as ClassEnrollmentWindowError).status).toBe(409);
      return true;
    });

    expect(executedLocks.some((entry) => entry.includes('class-session-binding:cls-archived'))).toBe(true);
    expect(mockTx.classEnrollmentWindow.create).not.toHaveBeenCalled();
  });

  it('P0-1: legacy unmapped local users can log in by unprefixed legacy ID by default even when PLATFORM_OIDC_ENFORCED=true', async () => {
    vi.resetModules();
    const { hash } = await import('bcryptjs');
    const realHash = await hash('secret', 4);
    const origEnforced = process.env.PLATFORM_OIDC_ENFORCED;
    const origLegacy = process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
    process.env.PLATFORM_OIDC_ENFORCED = 'true';
    delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;

    const findFirst = vi.fn(async () => null);
    const findMany = vi.fn(async () => [
      {
        id: 'legacy-stu-1',
        email: 'legacy@just.edu.cn',
        name: '存量学生',
        role: UserRole.STUDENT,
        passwordHash: realHash,
        loginName: 'just20230001',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        schoolId: 'school-just',
        isActive: true,
        mustChangePassword: false,
        school: {
          id: 'school-just',
          name: '江苏科技大学',
          prefix: 'just',
          authTrack: AuthTrack.CENTRAL_OIDC,
          isInternal: true,
          isActive: true,
        },
      },
    ]);
    const accountCount = vi.fn(async () => 0);

    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        user: {
          findFirst,
          findMany,
          findUnique: vi.fn(async () => ({ isActive: true, school: { isActive: true } })),
        },
        account: { count: accountCount },
      },
    }));

    try {
      const { authOptions } = await import('@/lib/auth');
      const credProvider = authOptions.providers.find((p) => 'credentials' in p) as {
        options: { authorize: (c: Record<string, string>) => Promise<unknown> };
      };
      const result = await credProvider.options.authorize({ email: '20230001', password: 'secret' });
      expect(result).toMatchObject({ id: 'legacy-stu-1', role: UserRole.STUDENT });
      expect(findFirst).toHaveBeenCalledTimes(1);
      expect(findMany).toHaveBeenCalledTimes(1);
    } finally {
      if (origEnforced === undefined) delete process.env.PLATFORM_OIDC_ENFORCED;
      else process.env.PLATFORM_OIDC_ENFORCED = origEnforced;
      if (origLegacy === undefined) delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
      else process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN = origLegacy;
      vi.doUnmock('@/lib/prisma');
    }
  });

  it('P1-5: JWT and session callbacks invalidate active session immediately when user or school is deactivated', async () => {
    vi.resetModules();
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        user: {
          findUnique: vi.fn(async () => ({
            isActive: false,
            school: { isActive: true },
          })),
        },
        account: { count: vi.fn(async () => 0) },
      },
    }));

    try {
      const { authOptions } = await import('@/lib/auth');
      const jwtResult = await authOptions.callbacks!.jwt!({
        token: { id: 'u-disabled', email: '', role: UserRole.STUDENT },
      } as never);
      expect(jwtResult.accountDisabled).toBe(true);

      const sessionResult = await authOptions.callbacks!.session!({
        session: { user: { id: 'u-disabled', role: UserRole.STUDENT }, expires: '2099-01-01' },
        token: jwtResult,
      } as never);
      expect(sessionResult.user).toBeUndefined();
      expect(sessionResult.error).toBe('ACCOUNT_DISABLED');
    } finally {
      vi.doUnmock('@/lib/prisma');
    }
  });

  it('P0-3: OIDC first-login provisioning does NOT merge into standalone iLab account whose username fell back into studentNumber', async () => {
    vi.resetModules();
    const createdUsers: Array<Record<string, unknown>> = [];
    const updatedUsers: Array<Record<string, unknown>> = [];
    const tx = {
      $executeRaw: vi.fn(async () => 0),
      account: {
        findMany: vi.fn(async () => []),
        create: vi.fn(async () => ({ id: 'acc-1' })),
        update: vi.fn(),
      },
      school: {
        findFirst: vi.fn(async () => ({ id: 'school-just', prefix: 'just' })),
      },
      ilabIdentityLink: {
        // Upstream did not supply explicit claimedStudentNo (only fallback username) -> empty match
        findMany: vi.fn(async () => []),
      },
      user: {
        findUnique: vi.fn(async () => null),
        // No preprovisioned CENTRAL_OIDC PLATFORM user
        findMany: vi.fn(async () => []),
        // Standalone iLab user甲 has fallback studentNumber == 乙's real studentNumber -> fail-closed legacy conflict
        findFirst: vi.fn(async () => ({ id: 'ilab-user-jia' })),
        update: vi.fn(async (args: Record<string, unknown>) => {
          updatedUsers.push(args);
          return null;
        }),
        create: vi.fn(async (args: Record<string, unknown>) => {
          createdUsers.push(args);
          return null;
        }),
      },
    };
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
    }));
    vi.doMock('@/lib/platform-access', () => ({
      confirmActLocalAccount: vi.fn(async () => true),
      platformAccountId: (issuer: string, subject: string) => `${issuer}|${subject}`,
    }));

    try {
      const { resolveLocalPlatformUser } = await import('@/lib/platform-local-account');
      const result = await resolveLocalPlatformUser({
        issuer: 'https://auth.example/realms/platform',
        subject: 'sub-yi',
        personId: 'person-yi',
        sessionVersion: 1,
        provisioning: {
          displayName: '乙同学',
          rosterKind: 'student',
          initialRole: 'STUDENT',
          overrideRole: null,
          staffNumbers: [],
          studentNumbers: ['20240099'],
          localUserId: null,
        },
      });
      expect(result).toBeNull();
      expect(updatedUsers).toHaveLength(0);
      expect(createdUsers).toHaveLength(0);
      expect(tx.account.create).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/platform-access');
    }
  });

  it('P1-7: PATCH /api/admin/schools/[schoolId] rejects case-insensitive duplicate name and prefix overlap inside shared governance lock', async () => {
    vi.resetModules();
    const locks: string[] = [];
    const tx = {
      $executeRaw: vi.fn(async (strings: TemplateStringsArray) => {
        locks.push(strings.join('?'));
        return 0;
      }),
      school: {
        findUnique: vi.fn(async () => ({
          id: 'school-b',
          code: 'schoolb',
          name: 'Beta School',
          prefix: 'beta',
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
          isInternal: false,
          isActive: true,
          _count: { users: 0, classes: 0 },
        })),
        findMany: vi.fn(async () => [
          { id: 'school-a', code: 'alpha', name: 'Alpha', prefix: 'ab' },
        ]),
        update: vi.fn(),
      },
    };
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
    }));
    vi.doMock('@/lib/school-identity', async () => {
      const actual = await vi.importActual<typeof import('@/lib/school-identity')>('@/lib/school-identity');
      return {
        ...actual,
        requireSchoolAdminOrProxy: vi.fn(async () => ({ actorId: 'admin-1', actorRole: 'ADMIN', viaProxy: false })),
      };
    });
    vi.doMock('@/lib/admin-operation-ledger-runtime', () => ({
      persistAdminOperationLedger: vi.fn(async () => undefined),
    }));

    try {
      const { PATCH } = await import('@/app/api/admin/schools/[schoolId]/route');
      const dupNameRes = await PATCH(
        new NextRequest('http://localhost/api/admin/schools/school-b', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'ALPHA' }),
        }),
        { params: Promise.resolve({ schoolId: 'school-b' }) },
      );
      expect(dupNameRes.status).toBe(409);

      const prefixConflictRes = await PATCH(
        new NextRequest('http://localhost/api/admin/schools/school-b', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: 'abc' }),
        }),
        { params: Promise.resolve({ schoolId: 'school-b' }) },
      );
      expect(prefixConflictRes.status).toBe(409);
      expect(locks.some((l) => l.includes('act:admin:schools:governance'))).toBe(true);
      expect(tx.school.update).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/school-identity');
      vi.doUnmock('@/lib/admin-operation-ledger-runtime');
    }
  });

  it('R2 P0-1: credentials login fails closed when new loginName shadows another internal user legacy employeeNumber', async () => {
    vi.resetModules();
    const { hash } = await import('bcryptjs');
    const sharedHash = await hash('same-pass', 4);
    const origLegacy = process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
    delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;

    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        user: {
          // Student has loginName='just100'
          findFirst: vi.fn(async () => ({
            id: 'student-100',
            email: 's100@just.edu.cn',
            name: '学生100',
            role: UserRole.STUDENT,
            passwordHash: sharedHash,
            loginName: 'just100',
            authTrack: AuthTrack.LOCAL_CREDENTIALS,
            schoolId: 'school-just',
            isActive: true,
            school: { id: 'school-just', name: '江苏科技大学', prefix: 'just', authTrack: AuthTrack.CENTRAL_OIDC, isInternal: true, isActive: true },
          })),
          // Another internal teacher has legacy employeeNumber='just100'
          findMany: vi.fn(async () => [
            {
              id: 'teacher-just100',
              email: 'tjust100@just.edu.cn',
              name: '教师just100',
              role: UserRole.TEACHER,
              passwordHash: sharedHash,
              loginName: 'justjust100',
              authTrack: AuthTrack.LOCAL_CREDENTIALS,
              schoolId: 'school-just',
              isActive: true,
              school: { id: 'school-just', name: '江苏科技大学', prefix: 'just', authTrack: AuthTrack.CENTRAL_OIDC, isInternal: true, isActive: true },
            },
          ]),
        },
        account: { count: vi.fn(async () => 0) },
      },
    }));

    try {
      const { authOptions } = await import('@/lib/auth');
      const credProvider = authOptions.providers.find((p) => 'credentials' in p) as {
        options: { authorize: (c: Record<string, string>) => Promise<unknown> };
      };
      // Must NOT silently log into student-100 when teacher-just100 also owns legacy identifier 'just100'
      const result = await credProvider.options.authorize({ email: 'just100', password: 'same-pass' });
      expect(result).toBeNull();
    } finally {
      if (origLegacy === undefined) delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
      else process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN = origLegacy;
      vi.doUnmock('@/lib/prisma');
    }
  });

  it('R2 P0-3: OIDC claim rejects backfilled IlabIdentityLink whose session_state lacks explicitNameVerified marker', async () => {
    vi.resetModules();
    const tx = {
      $executeRaw: vi.fn(async () => 0),
      account: {
        findMany: vi.fn(async () => []),
        findUnique: vi.fn(async () => ({
          // Legacy session_state where displayName was a username fallback (no explicitNameVerified)
          session_state: JSON.stringify({ username: 'zhangsan', displayName: '张三', studentNumber: '20240088' }),
        })),
        create: vi.fn(),
        update: vi.fn(),
      },
      school: {
        findFirst: vi.fn(async () => ({ id: 'school-just', prefix: 'just' })),
      },
      ilabIdentityLink: {
        findMany: vi.fn(async () => [
          {
            userId: 'ilab-legacy-u1',
            providerAccountId: 'app1:zhangsan',
            ilabUsername: 'zhangsan',
            pairingMethod: 'backfill',
            claimedName: '张三',
            claimedStudentNo: '20240088',
            user: {
              id: 'ilab-legacy-u1',
              role: UserRole.STUDENT,
              email: null,
              name: '张三',
              loginName: null,
              authTrack: AuthTrack.LOCAL_CREDENTIALS,
              schoolId: 'school-just',
              isActive: true,
              mustChangePassword: false,
              school: { id: 'school-just', name: '江苏科技大学', prefix: 'just', isActive: true },
            },
          },
        ]),
      },
      user: {
        findUnique: vi.fn(async () => null),
        findMany: vi.fn(async () => []),
        findFirst: vi.fn(async () => ({ id: 'ilab-legacy-u1' })),
        update: vi.fn(),
        create: vi.fn(),
      },
    };
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
    }));
    vi.doMock('@/lib/platform-access', () => ({
      confirmActLocalAccount: vi.fn(async () => true),
      platformAccountId: (issuer: string, subject: string) => `${issuer}|${subject}`,
    }));

    try {
      const { resolveLocalPlatformUser } = await import('@/lib/platform-local-account');
      const result = await resolveLocalPlatformUser({
        issuer: 'https://auth.example/realms/platform',
        subject: 'sub-zs',
        personId: 'person-zs',
        sessionVersion: 1,
        provisioning: {
          displayName: '张三',
          rosterKind: 'student',
          initialRole: 'STUDENT',
          overrideRole: null,
          staffNumbers: [],
          studentNumbers: ['20240088'],
          localUserId: null,
        },
      });
      expect(result).toBeNull();
      expect(tx.user.update).not.toHaveBeenCalled();
      expect(tx.account.create).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/platform-access');
    }
  });

  it('R2 P1-5: auth jwt/session fail closed on DB connectivity error during active-state check, and POST /api/ilab/grant clears cookie on 403 disabled', async () => {
    vi.resetModules();
    const dbErr = Object.assign(new Error('db unreachable'), {
      code: 'P1001',
      name: 'PrismaClientKnownRequestError',
    });
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        user: {
          findUnique: vi.fn(async () => {
            throw dbErr;
          }),
        },
        account: { count: vi.fn(async () => 0) },
      },
    }));

    try {
      const { authOptions } = await import('@/lib/auth');
      const jwtResult = await authOptions.callbacks!.jwt!({
        token: { id: 'teacher-1', email: 't@example.test', role: UserRole.TEACHER },
      } as never);
      expect(jwtResult.authStateCheckFailed).toBe(true);

      const sessionResult = await authOptions.callbacks!.session!({
        session: { user: { id: 'teacher-1', role: UserRole.TEACHER }, expires: '2099-01-01' },
        token: jwtResult,
      } as never);
      expect(sessionResult.user).toBeUndefined();
      expect(sessionResult.error).toBe('AUTH_STATE_UNAVAILABLE');
    } finally {
      vi.doUnmock('@/lib/prisma');
    }

    vi.resetModules();
    const { IlabAccountDisabledError } = await import('@/features/ilab/adapters/ilab-account-service');
    vi.doMock('@/features/ilab/ilab-client', () => ({
      exchangeIlabTicket: vi.fn(async () => ({
        accessToken: 'tok-1',
        username: 'u1',
        displayName: '停用学生',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
      })),
    }));
    vi.doMock('@/features/ilab/adapters/ilab-account-service', async () => {
      const actual = await vi.importActual<typeof import('@/features/ilab/adapters/ilab-account-service')>(
        '@/features/ilab/adapters/ilab-account-service',
      );
      return {
        ...actual,
        ensureIlabPlatformUser: vi.fn(async () => {
          throw new IlabAccountDisabledError();
        }),
      };
    });

    try {
      const { POST } = await import('@/app/api/ilab/grant/route');
      const res = await POST(new Request('http://localhost/api/ilab/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket: 'valid-ticket' }),
      }));
      expect(res.status).toBe(403);
      const setCookie = res.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain('Max-Age=0');
    } finally {
      vi.doUnmock('@/features/ilab/ilab-client');
      vi.doUnmock('@/features/ilab/adapters/ilab-account-service');
    }
  });

  it('R2 P1-3 & P1-8: historical-rebuild freeze stores null live scores and omits paths mutated after windowEnd', async () => {
    const { freezeStudentClassWindowSnapshot } = await import('@/lib/class-enrollment-window');
    let capturedCreate: Record<string, unknown> | null = null;
    const mockTx = {
      studentClassWindowSnapshot: {
        upsert: vi.fn(async (args: { create: Record<string, unknown> }) => {
          capturedCreate = args.create;
          return args.create;
        }),
      },
      user: {
        findUnique: vi.fn(async () => ({
          name: '李四',
          loginName: 'just2024002',
          profile: { studentNumber: '2024002', techScore: 96, ethicsScore: 99 },
        })),
      },
      classSession: { findMany: vi.fn(async () => []) },
      knowledgeProgress: { findMany: vi.fn(async () => []) },
      userProgress: { findMany: vi.fn(async () => []) },
      studentRiskFlag: { findMany: vi.fn(async () => []) },
      studentStepResponse: { count: vi.fn(async () => 0) },
      simulationRun: { count: vi.fn(async () => 0) },
      virtualSimulationReport: {
        count: vi.fn(async () => 1),
        findMany: vi.fn(async () => [
          {
            id: 'rep-mutated',
            clientRef: 'ref-1',
            experimentKey: 'destroyer-course',
            experimentVersion: 'v1',
            title: '驱逐舰实验',
            status: 'finalized',
            revision: 3,
            sections: { postTransfer: 'leaked' },
            evidenceRefs: {},
            rubric: null,
            teacherFeedback: 'after-transfer-grade',
            reportHtml: '<p>post-transfer</p>',
            score: 98,
            maxScore: 100,
            reviewedAt: new Date('2026-01-13T00:00:00Z'),
            finalizedAt: new Date('2026-01-13T00:00:00Z'),
            createdAt: new Date('2026-01-03T00:00:00Z'),
            updatedAt: new Date('2026-01-13T00:00:00Z'),
          },
        ]),
      },
      assignmentSubmission: { count: vi.fn(async () => 0) },
      arenaSubmission: { count: vi.fn(async () => 0) },
      learningPath: {
        findMany: vi.fn(async () => [
          {
            id: 'path-mutated-after-end',
            classId: 'cls-a',
            title: 'A班路径',
            description: 'desc',
            estimatedTime: 30,
            goalId: 'control-correction',
            pathStatus: 'completed',
            currentNodeId: 'n2',
            pathPayload: { completedNodeIds: ['n1', 'n2'] },
            explanationPayload: { llmNarrative: { headline: 'post-window' } },
            createdAt: new Date('2026-01-02T00:00:00Z'),
            updatedAt: new Date('2026-01-13T00:00:00Z'),
          },
        ]),
      },
      learningFact: { findMany: vi.fn(async () => []) },
    };

    await freezeStudentClassWindowSnapshot(
      mockTx,
      {
        id: 'win-hist-1',
        classId: 'cls-a',
        teacherId: 't-a',
        studentUserId: 'stu-2',
        joinedAt: new Date('2026-01-01T00:00:00Z'),
        leftAt: new Date('2026-01-05T00:00:00Z'),
      },
      new Date('2026-01-05T00:00:00Z'),
      { mode: 'historical-rebuild' },
    );

    expect(capturedCreate).not.toBeNull();
    const meta = (capturedCreate as unknown as { studentSnapshotMeta: Record<string, unknown> }).studentSnapshotMeta;
    expect(meta.techScore).toBeNull();
    expect(meta.ethicsScore).toBeNull();
    expect(meta.snapshotOrigin).toBe('historical-rebuild');
    expect(meta.snapshotSchemaVersion).toBe(2);
    expect(meta.learningPathsSnapshot).toEqual([]);
    const frozenReports = meta.vesselReportsSnapshot as Array<Record<string, unknown>>;
    expect(frozenReports).toHaveLength(1);
    expect(frozenReports[0]?.redactedAfterWindowEnd).toBe(true);
    expect(frozenReports[0]?.reportHtml).toBe('');
    expect(frozenReports[0]?.score).toBeNull();
  });

  it('R2 P1-11: graph overlay recomputes or nullifies full-history masteryLevel/confidence when evidence is clamped to teacher window', async () => {
    vi.resetModules();
    const windowStart = new Date('2026-01-01T00:00:00Z');
    const windowEnd = new Date('2026-01-05T23:59:59Z');
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        teachingResource: { findMany: vi.fn(async () => []) },
        class: {
          findUnique: vi.fn(async () => ({ id: 'cls-a', teacherId: 'teacher-a', isActive: true })),
        },
        classEnrollmentWindow: {
          findMany: vi.fn(async () => [
            {
              id: 'win-a',
              classId: 'cls-a',
              studentUserId: 'stu-1',
              teacherId: 'teacher-a',
              schoolId: 'school-1',
              status: ClassEnrollmentStatus.TRANSFERRED,
              joinedAt: windowStart,
              leftAt: windowEnd,
              endedReason: 'transfer',
              endedById: null,
              snapshot: null,
            },
          ]),
        },
        classSession: { findMany: vi.fn(async () => [{ id: 'sess-a' }]) },
        learningFact: {
          findMany: vi.fn(async () => [
            {
              id: 'fact-in-a',
              startedAt: new Date('2026-01-03T10:00:00Z'),
              sessionId: 'sess-a',
              contextJson: { classId: 'cls-a' },
              score: 0.4,
              outcome: 'partial',
            },
          ]),
          count: vi.fn(async () => 1),
        },
        learningPath: { findMany: vi.fn(async () => []) },
      },
    }));
    vi.doMock('@/lib/course-bundle', () => ({
      loadAllLessonRuntimeResourceCatalogEntries: vi.fn(async () => []),
      loadAllTextbookStructureRuntimeCatalogEntries: vi.fn(async () => []),
      loadAllTextbookStructureUnitProjections: vi.fn(async () => []),
    }));
    vi.doMock('@/lib/resource-registry-metadata', () => ({
      getAllRegisteredResourceMetadata: vi.fn(() => []),
    }));
    vi.doMock('@/lib/teacher-resource-node-data', () => ({
      buildResourceNodeRegistryFromTeachingResources: vi.fn(() => ({ resources: {}, nodes: {} })),
      loadRuntimeResourceProjectionInputs: vi.fn(async () => []),
    }));
    vi.doMock('@/features/personalization/learner-state/public-api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/features/personalization/learner-state/public-api')>();
      return {
        ...actual,
        isAdaptiveLearnerStateServiceEnabled: () => true,
        readLearnerState: vi.fn(async () => ({
          userId: 'stu-1',
          roleScope: { role: 'teacher', classId: 'cls-a', privacyScopes: ['student-visible'] },
          generatedAt: '2026-01-20T00:00:00Z',
          knowledgeMastery: {
            tags: {
              'node-1': {
                posteriorMastery: 0.86,
                confidence: 0.91,
                evidenceCount: 2,
                source: 'adaptive-assessment',
                algorithmVersion: 'bkt-v1',
                lastUpdatedAt: '2026-01-12T00:00:00Z',
                freshness: 'current',
                supportingEvidenceRefs: [
                  { sourceType: 'LearningFact', sourceId: 'fact-in-a', evidenceAt: '2026-01-03T10:00:00Z', privacyScope: 'student-visible' },
                  { sourceType: 'LearningFact', sourceId: 'fact-in-b', evidenceAt: '2026-01-12T10:00:00Z', privacyScope: 'student-visible' },
                ],
                limitations: [],
              },
            },
          },
          masteryTraceability: {
            knowledgeTargets: {
              'node-1': {
                targetId: 'node-1',
                targetKind: 'knowledge',
                masteryLevel: 0.86,
                confidence: 0.91,
                freshness: 'current',
                supportingEvidenceRefs: [
                  { sourceType: 'LearningFact', sourceId: 'fact-in-a', evidenceAt: '2026-01-03T10:00:00Z', privacyScope: 'student-visible' },
                  { sourceType: 'LearningFact', sourceId: 'fact-in-b', evidenceAt: '2026-01-12T10:00:00Z', privacyScope: 'student-visible' },
                ],
                sourceCoverage: {},
                limitations: [],
              },
              'node-unscored': {
                targetId: 'node-unscored',
                targetKind: 'knowledge',
                masteryLevel: 0.86,
                confidence: 0.91,
                freshness: 'current',
                supportingEvidenceRefs: [
                  { sourceType: 'AdaptiveAssessmentAnswer', sourceId: 'ans-a', evidenceAt: '2026-01-03T10:00:00Z', privacyScope: 'student-visible' },
                  { sourceType: 'AdaptiveAssessmentAnswer', sourceId: 'ans-b', evidenceAt: '2026-01-12T10:00:00Z', privacyScope: 'student-visible' },
                ],
                sourceCoverage: {},
                limitations: [],
              },
            },
            capabilityTargets: {},
          },
          risks: { activeFlags: [] },
        })),
      };
    });

    try {
      const { buildGraphCenterCoverageSources } = await import('@/lib/data-governance/graph-center-sources');
      const res = await buildGraphCenterCoverageSources({
        viewerRole: 'TEACHER',
        viewerUserId: 'teacher-a',
        requestedClassId: 'cls-a',
        requestedLearnerId: 'stu-1',
      });
      const state = res.learnerOverlay?.state;
      // node-1 must be recomputed from in-window fact (0.4), NOT full-history 0.86 / 0.91
      expect(state?.masteryTraceability?.knowledgeTargets?.['node-1']?.masteryLevel).toBe(0.4);
      expect(state?.masteryTraceability?.knowledgeTargets?.['node-1']?.confidence).toBeLessThan(0.91);
      expect(state?.knowledgeMastery?.tags?.['node-1']?.posteriorMastery).toBe(0.4);
      // node-unscored has no recomputable in-window score -> masteryLevel must become null, confidence 0
      expect(state?.masteryTraceability?.knowledgeTargets?.['node-unscored']?.masteryLevel).toBeNull();
      expect(state?.masteryTraceability?.knowledgeTargets?.['node-unscored']?.confidence).toBe(0);
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/course-bundle');
      vi.doUnmock('@/lib/resource-registry-metadata');
      vi.doUnmock('@/lib/teacher-resource-node-data');
      vi.doUnmock('@/features/personalization/learner-state/public-api');
    }
  });

  it('R2 P1-12 & Kimi P1-5: vessel report denies missing window, blocks post-window trace chunks, and protects post-window mutated report HTML/review', async () => {
    vi.resetModules();
    const baseReport = {
      id: 'rep-1',
      clientRef: 'ref-1',
      userId: 'stu-1',
      classId: 'cls-a',
      reviewerId: null as string | null,
      experimentKey: 'destroyer-course',
      experimentVersion: 'v1',
      status: 'submitted',
      revision: 2,
      title: '驱逐舰实验',
      score: 95,
      maxScore: 100,
      reportHtml: '<p>post-window-mutated-html</p>',
      stepScores: [],
      sections: { s1: 'post-window' },
      evidenceRefs: {},
      rubric: null,
      teacherFeedback: 'post-window-feedback',
      reviewedAt: null,
      finalizedAt: null,
      createdAt: new Date('2026-01-03T00:00:00Z'),
      updatedAt: new Date('2026-01-12T00:00:00Z'),
    };
    let windowsMock: Array<Record<string, unknown>> = [];
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        virtualSimulationReport: {
          findUnique: vi.fn(async () => baseReport),
          findUniqueOrThrow: vi.fn(async () => baseReport),
        },
        classEnrollmentWindow: {
          findMany: vi.fn(async () => windowsMock),
        },
        studentClassWindowSnapshot: {
          findUnique: vi.fn(async () => null),
        },
        simulationRun: { findMany: vi.fn(async () => []) },
        studentModelArtifact: { findMany: vi.fn(async () => []) },
        comparisonArtifact: { findMany: vi.fn(async () => []) },
        stepSubmissionAttempt: { findMany: vi.fn(async () => []) },
        simulationTrace: {
          findFirst: vi.fn(async () => ({
            id: 'trace-post-window',
            createdAt: new Date('2026-01-12T00:00:00Z'),
            sampleStorageUri: 'cas://post-window-trace',
            run: {
              id: 'run-1',
              status: 'completed',
              createdAt: new Date('2026-01-03T00:00:00Z'),
              summary: {
                schema: 'act.vessel-run-storage.v1',
                reportId: 'rep-1',
                experimentKey: 'destroyer-course:ref-1',
                stepSequence: 1,
                lastTimeS: 10,
              },
            },
          })),
        },
        $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn({
          $queryRaw: vi.fn(async () => []),
          virtualSimulationReport: { findUniqueOrThrow: vi.fn(async () => baseReport) },
        })),
      },
    }));
    vi.doMock('@/lib/data-governance/simulation-trace-cas', () => ({
      readSimulationTraceChunk: vi.fn(async () => ({ samples: [1, 2, 3] })),
    }));

    try {
      const {
        readVesselReportEvidence,
        readVesselReportWork,
        reviewVesselCourseReport,
      } = await import('@/features/ilab/course-report-review');

      // 1) Missing window -> fail-closed 404 (Kimi P1-5)
      windowsMock = [];
      await expect(
        readVesselReportEvidence({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-1'),
      ).rejects.toMatchObject({ status: 404 });

      // 2) Matched closed window [Jan 1, Jan 5]: trace chunk appended on Jan 12 must be rejected 404 (Astra P1-12)
      windowsMock = [
        {
          id: 'win-a',
          classId: 'cls-a',
          studentUserId: 'stu-1',
          status: 'TRANSFERRED',
          joinedAt: new Date('2026-01-01T00:00:00Z'),
          leftAt: new Date('2026-01-05T23:59:59Z'),
        },
      ];
      await expect(
        readVesselReportWork({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-1', 'trace', 'trace-post-window'),
      ).rejects.toMatchObject({ status: 404 });

      // 3) Historical report edited after windowEnd (Jan 12 > Jan 5) without frozen copy must NOT expose mutated HTML/score
      const evidence = await readVesselReportEvidence({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-1');
      expect(evidence.reportHtml).toBe('');
      expect(evidence.report.score).toBeNull();
      expect(evidence.report.teacherFeedback).toBeNull();

      // 4) Historical teacher cannot overwrite a report mutated after windowEnd -> 409
      await expect(
        reviewVesselCourseReport({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-1', {
          action: 'start',
          expectedRevision: 2,
          feedback: '',
          steps: [],
        }),
      ).rejects.toMatchObject({ status: 409 });
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/data-governance/simulation-trace-cas');
    }
  });

  it('R2 P1-7 & P2-2: admin user import binds per-row school digest across preview/commit and enforces exact buildLoginName under lock (rejecting abc -> ab)', async () => {
    vi.resetModules();
    const { buildWorkbookBuffer } = await import('@/lib/server-spreadsheet');
    const xlsxBuf = await buildWorkbookBuffer('users', [
      ['账号', '姓名', '角色', '学校'],
      ['100', '外校生甲', 'STUDENT', '合作学院'],
    ]);

    const schoolState = {
      id: 'school-ext-a',
      code: 'exta',
      name: '合作学院',
      prefix: 'abc',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      isActive: true,
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    };
    let liveSchoolPrefixInLock = 'abc';

    const tx = {
      $executeRaw: vi.fn(async () => 0),
      school: {
        findUnique: vi.fn(async () => ({
          prefix: liveSchoolPrefixInLock,
          isActive: true,
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
          updatedAt: schoolState.updatedAt,
        })),
      },
      user: {
        create: vi.fn(),
        findMany: vi.fn(async () => []),
      },
      studentProfile: { create: vi.fn() },
      mission: { findMany: vi.fn(async () => []) },
      userProgress: { createMany: vi.fn() },
      adminOperationLedger: { create: vi.fn() },
      adminOperationArtifact: { createMany: vi.fn() },
    };

    vi.doMock('@/lib/admin', () => ({
      requireAdminSession: vi.fn(async () => ({ user: { id: 'admin-1', role: UserRole.ADMIN } })),
    }));
    vi.doMock('@/lib/admin-operation-ledger-runtime', () => ({
      persistAdminOperationLedger: vi.fn(async () => undefined),
    }));
    vi.doMock('@/lib/user-sync', () => ({
      initializeUserProgress: vi.fn(async () => undefined),
    }));
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        school: {
          findMany: vi.fn(async () => [{ ...schoolState }]),
          findFirst: vi.fn(async () => ({ ...schoolState })),
        },
        user: {
          findMany: vi.fn(async () => []),
          findFirst: vi.fn(async () => null),
        },
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
    }));

    const buildRequest = (mode: 'preview' | 'commit', digest?: string) => {
      const formData = new FormData();
      formData.append(
        'file',
        new File([new Uint8Array(xlsxBuf)], 'users.xlsx', {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      );
      formData.append('mode', mode);
      if (digest) formData.append('previewBindingDigest', digest);
      return new Request('http://localhost/api/admin/users/import', { method: 'POST', body: formData });
    };

    try {
      const { POST } = await import('@/app/api/admin/users/import/route');
      // 1) Preview captures per-row binding digest for school-ext-a (prefix 'abc')
      const previewRes = await POST(buildRequest('preview'));
      expect(previewRes.status).toBe(200);
      const previewJson = await previewRes.json() as { previewBindingDigest?: string; created?: number };
      expect(previewJson.created).toBe(1);
      expect(previewJson.previewBindingDigest).toBeTruthy();

      // 2) School is renamed/swapped after preview -> different school id resolves for '合作学院' -> commit with old digest fails 409
      schoolState.id = 'school-ext-b';
      const driftRes = await POST(buildRequest('commit', previewJson.previewBindingDigest));
      expect(driftRes.status).toBe(409);

      // 3) Prefix shortens 'abc' -> 'ab' concurrently while entering governance lock -> exact buildLoginName rejects 'abc100' (NOT fooled by startsWith('ab'))
      schoolState.id = 'school-ext-a';
      liveSchoolPrefixInLock = 'ab';
      const prefixRaceRes = await POST(buildRequest('commit'));
      const prefixRaceJson = await prefixRaceRes.json() as { created?: number; failed?: number };
      expect(prefixRaceJson.created).toBe(0);
      expect(prefixRaceJson.failed).toBe(1);
      expect(tx.user.create).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('@/lib/admin');
      vi.doUnmock('@/lib/admin-operation-ledger-runtime');
      vi.doUnmock('@/lib/user-sync');
      vi.doUnmock('@/lib/prisma');
    }
  });

  it('R3 P1-R1: standalone passwordless iLab visitor does NOT block external school loginName authentication', async () => {
    vi.resetModules();
    const { hash } = await import('bcryptjs');
    const pwHash = await hash('ext-pass', 4);
    const origLegacy = process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
    delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;

    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        user: {
          findFirst: vi.fn(async () => ({
            id: 'ext-stu-hd100',
            email: null,
            name: '外校生',
            role: UserRole.STUDENT,
            passwordHash: pwHash,
            loginName: 'hd100',
            authTrack: AuthTrack.LOCAL_CREDENTIALS,
            schoolId: 'school-hd',
            isActive: true,
            accountSource: 'PLATFORM',
            school: { id: 'school-hd', name: '海大', prefix: 'hd', authTrack: AuthTrack.LOCAL_CREDENTIALS, isInternal: false, isActive: true },
          })),
          // Even if a mock returns an unrelated passwordless ILAB visitor, defense-in-depth must ignore it
          findMany: vi.fn(async () => [
            {
              id: 'ilab-guest-hd100',
              email: null,
              name: 'hd100',
              role: UserRole.STUDENT,
              passwordHash: null,
              accountSource: 'ILAB',
              schoolId: null,
              isActive: true,
            },
          ]),
        },
        account: { count: vi.fn(async () => 0) },
      },
    }));

    try {
      const { authOptions } = await import('@/lib/auth');
      const credProvider = authOptions.providers.find((p) => 'credentials' in p) as {
        options: { authorize: (c: Record<string, string>) => Promise<unknown> };
      };
      const result = await credProvider.options.authorize({ email: 'hd100', password: 'ext-pass' });
      expect(result).toMatchObject({ id: 'ext-stu-hd100', loginName: 'hd100' });
    } finally {
      if (origLegacy === undefined) delete process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN;
      else process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN = origLegacy;
      vi.doUnmock('@/lib/prisma');
    }
  });

  it('R3 P1-8: historical path redaction clears narrative and resets pathStatus when no frozen path slice exists', async () => {
    vi.resetModules();
    const windowStart = new Date('2026-01-01T00:00:00Z');
    const windowEnd = new Date('2026-01-05T23:59:59Z');
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        learningPath: {
          findMany: vi.fn(async () => [
            {
              id: 'path-1',
              userId: 'stu-1',
              classId: 'cls-a',
              title: '控制校正路径',
              description: '路径描述',
              estimatedTime: 30,
              goalId: 'control-correction',
              plannerVersion: 'act-path-v2',
              pathStatus: 'completed',
              currentNodeId: 'n2',
              pathPayload: {
                schemaVersion: 'act-path-v2',
                goalId: 'control-correction',
                nodes: [
                  { nodeId: 'n1', label: '节点1', status: 'completed', priority: 'required', estimatedMinutes: 15, rationale: 'r1' },
                  { nodeId: 'n2', label: '节点2', status: 'completed', priority: 'required', estimatedMinutes: 15, rationale: 'r2' },
                ],
                completedNodeIds: ['n1', 'n2'],
                skippedNodeIds: [],
              },
              explanationPayload: {
                llmNarrative: {
                  headline: '离班后完成',
                  summary: 'after transfer summary',
                  nextActionAdvice: 'advice',
                },
              },
              createdAt: new Date('2026-01-02T00:00:00Z'),
              updatedAt: new Date('2026-01-13T00:00:00Z'),
            },
          ]),
        },
      },
    }));
    vi.doMock('@/lib/data-governance/portrait-reconciliation-access', () => ({
      resolveTeacherStudentPortraitAccess: vi.fn(async () => ({
        ok: true,
        accessMode: 'HISTORICAL',
        windowStart,
        windowEnd,
        classData: { id: 'cls-a', name: 'A班' },
        studentProfile: {
          studentNumber: '2024001',
          className: 'A班',
          user: { id: 'stu-1', name: '张三', email: 's1@example.test' },
        },
        snapshot: { studentSnapshotMeta: { learningPathsSnapshot: [] } },
      })),
    }));

    try {
      const { getTeacherStudentPathsV2 } = await import('@/features/learning-path-v2/repository');
      const res = await getTeacherStudentPathsV2({
        actorId: 'teacher-a',
        actorRole: 'TEACHER',
        classId: 'cls-a',
        studentId: 'stu-1',
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.paths).toHaveLength(1);
        expect(res.paths[0]?.narrative).toBeNull();
        expect(res.paths[0]?.pathStatus).toBe('active');
        expect(res.paths[0]?.progress.percent).toBe(0);
      }
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/data-governance/portrait-reconciliation-access');
    }
  });

  it('R3 P1-11: graph overlay fails closed (recomputes/nullifies) when out-of-window check throws', async () => {
    vi.resetModules();
    const windowStart = new Date('2026-01-01T00:00:00Z');
    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        teachingResource: { findMany: vi.fn(async () => []) },
        class: { findUnique: vi.fn(async () => ({ id: 'cls-a', teacherId: 'teacher-a', isActive: true })) },
        classEnrollmentWindow: {
          findMany: vi.fn(async () => [
            {
              id: 'win-active',
              classId: 'cls-a',
              studentUserId: 'stu-1',
              teacherId: 'teacher-a',
              schoolId: 'school-1',
              status: ClassEnrollmentStatus.ACTIVE,
              joinedAt: windowStart,
              leftAt: null,
              endedReason: null,
              endedById: null,
              snapshot: null,
            },
          ]),
          // Simulate failure during out-of-window probe -> must fail closed (.catch(() => true)) and recompute from in-window fact (0.3)
          findFirst: vi.fn(async () => {
            throw new Error('simulated out-of-window db error');
          }),
        },
        classSession: { findMany: vi.fn(async () => [{ id: 'sess-a' }]) },
        learningFact: {
          findMany: vi.fn(async () => [
            {
              id: 'fact-in-a',
              startedAt: new Date('2026-01-03T10:00:00Z'),
              sessionId: 'sess-a',
              contextJson: { classId: 'cls-a' },
              score: 0.3,
              outcome: 'partial',
            },
          ]),
          // Simulate failure during out-of-window probe -> must fail closed and recompute from in-window fact (0.3), NOT keep 0.86
          count: vi.fn(async () => {
            throw new Error('simulated out-of-window db error');
          }),
        },
        learningPath: { findMany: vi.fn(async () => []) },
      },
    }));
    vi.doMock('@/lib/course-bundle', () => ({
      loadAllLessonRuntimeResourceCatalogEntries: vi.fn(async () => []),
      loadAllTextbookStructureRuntimeCatalogEntries: vi.fn(async () => []),
      loadAllTextbookStructureUnitProjections: vi.fn(async () => []),
    }));
    vi.doMock('@/lib/resource-registry-metadata', () => ({
      getAllRegisteredResourceMetadata: vi.fn(() => []),
    }));
    vi.doMock('@/lib/teacher-resource-node-data', () => ({
      buildResourceNodeRegistryFromTeachingResources: vi.fn(() => ({ resources: {}, nodes: {} })),
      loadRuntimeResourceProjectionInputs: vi.fn(async () => []),
    }));
    vi.doMock('@/features/personalization/learner-state/public-api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/features/personalization/learner-state/public-api')>();
      return {
        ...actual,
        isAdaptiveLearnerStateServiceEnabled: () => true,
        readLearnerState: vi.fn(async () => ({
          userId: 'stu-1',
          roleScope: { role: 'teacher', classId: 'cls-a', privacyScopes: ['student-visible'] },
          generatedAt: '2026-01-20T00:00:00Z',
          knowledgeMastery: { tags: {} },
          masteryTraceability: {
            knowledgeTargets: {
              'node-1': {
                targetId: 'node-1',
                targetKind: 'knowledge',
                masteryLevel: 0.86,
                confidence: 0.91,
                freshness: 'current',
                supportingEvidenceRefs: [
                  { sourceType: 'LearningFact', sourceId: 'fact-in-a', evidenceAt: '2026-01-03T10:00:00Z', privacyScope: 'student-visible' },
                ],
                sourceCoverage: {},
                limitations: [],
              },
            },
            capabilityTargets: {},
          },
          risks: { activeFlags: [] },
        })),
      };
    });

    try {
      const { buildGraphCenterCoverageSources } = await import('@/lib/data-governance/graph-center-sources');
      const res = await buildGraphCenterCoverageSources({
        viewerRole: 'TEACHER',
        viewerUserId: 'teacher-a',
        requestedClassId: 'cls-a',
        requestedLearnerId: 'stu-1',
      });
      expect(res.learnerOverlay?.state?.masteryTraceability?.knowledgeTargets?.['node-1']?.masteryLevel).toBe(0.3);
      expect(res.learnerOverlay?.state?.masteryTraceability?.knowledgeTargets?.['node-1']?.confidence).toBeLessThan(0.91);
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/course-bundle');
      vi.doUnmock('@/lib/resource-registry-metadata');
      vi.doUnmock('@/lib/teacher-resource-node-data');
      vi.doUnmock('@/features/personalization/learner-state/public-api');
    }
  });

  it('R3 P1-12 & Kimi P1-5: reviewer fallback without matching teacher window denies prior-teacher artifacts, and post-window run summary is recomputed from in-window traces', async () => {
    vi.resetModules();
    const unclassedReport = {
      id: 'rep-unclassed',
      clientRef: 'ref-unclassed',
      userId: 'stu-1',
      classId: null,
      reviewerId: 'teacher-a',
      experimentKey: 'destroyer-course',
      experimentVersion: 'v1',
      status: 'reviewed',
      revision: 2,
      title: '无班级实验报告',
      score: 88,
      maxScore: 100,
      reportHtml: '<p>html</p>',
      stepScores: [],
      sections: {},
      evidenceRefs: {},
      rubric: null,
      teacherFeedback: 'ok',
      reviewedAt: new Date('2026-01-08T00:00:00Z'),
      finalizedAt: null,
      createdAt: new Date('2026-01-07T00:00:00Z'),
      updatedAt: new Date('2026-01-08T00:00:00Z'),
    };
    const classedReport = {
      ...unclassedReport,
      id: 'rep-classed',
      clientRef: 'ref-classed',
      classId: 'cls-a',
      createdAt: new Date('2026-01-03T00:00:00Z'),
      updatedAt: new Date('2026-01-04T00:00:00Z'),
    };
    let currentReport = unclassedReport;
    let windowsMock: Array<Record<string, unknown>> = [];

    vi.doMock('@/lib/prisma', () => ({
      prisma: {
        virtualSimulationReport: {
          findUnique: vi.fn(async () => currentReport),
        },
        classEnrollmentWindow: {
          findMany: vi.fn(async () => windowsMock),
        },
        simulationRun: {
          findMany: vi.fn(async () => [
            {
              id: 'run-1',
              sourceRefId: 'run-ref-1',
              status: 'completed',
              createdAt: new Date('2026-01-03T00:00:00Z'),
              updatedAt: new Date('2026-01-12T00:00:00Z'),
              summary: {
                schema: 'act.vessel-run-storage.v1',
                reportId: 'rep-classed',
                experimentKey: 'destroyer-course:ref-classed',
                stepSequence: 1,
                chunkCount: 2,
                controlCount: 50,
                lastTimeS: 99,
              },
              traces: [
                {
                  id: 'trace-1',
                  chunkIndex: 0,
                  sampleCount: 30,
                  createdAt: new Date('2026-01-03T01:00:00Z'),
                  summaryMetrics: { lastTimeS: 30 },
                },
              ],
            },
          ]),
        },
        studentModelArtifact: {
          findMany: vi.fn(async () => [{ id: 'model-teacher-x', createdAt: new Date('2026-01-01T12:00:00Z') }]),
        },
        comparisonArtifact: {
          findMany: vi.fn(async () => [{ id: 'comp-teacher-x', createdAt: new Date('2026-01-01T12:00:00Z') }]),
        },
        stepSubmissionAttempt: {
          findMany: vi.fn(async () => [{ id: 'att-teacher-x', createdAt: new Date('2026-01-01T12:00:00Z') }]),
        },
      },
    }));
    vi.doMock('@/lib/data-governance/simulation-trace-cas', () => ({
      readSimulationTraceChunk: vi.fn(async () => ({ leaked: true })),
    }));

    try {
      const { readVesselReportEvidence, readVesselReportWork } = await import('@/features/ilab/course-report-review');

      // 1) Teacher X (Jan 1) -> Teacher A reviewed unclassed report (Jan 8) -> Student left A -> no matching window for A:
      // Must NOT use start=0 to leak Teacher X's Jan 1 artifacts!
      currentReport = unclassedReport;
      windowsMock = [];
      const fallbackEvidence = await readVesselReportEvidence({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-unclassed');
      expect(fallbackEvidence.models).toEqual([]);
      expect(fallbackEvidence.comparisons).toEqual([]);
      expect(fallbackEvidence.attempts).toEqual([]);
      expect(fallbackEvidence.runs).toEqual([]);
      await expect(
        readVesselReportWork({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-unclassed', 'attempt', 'att-teacher-x'),
      ).rejects.toMatchObject({ status: 404 });

      // 2) Historical window [Jan 1, Jan 5] where run received a 2nd chunk on Jan 12 (live chunkCount=2, controlCount=50, lastTimeS=99):
      // Returned run summary must be recomputed from in-window trace (chunkCount=1, controlCount=30, timeS=30)
      currentReport = classedReport;
      windowsMock = [
        {
          id: 'win-a',
          classId: 'cls-a',
          studentUserId: 'stu-1',
          status: 'TRANSFERRED',
          joinedAt: new Date('2026-01-01T00:00:00Z'),
          leftAt: new Date('2026-01-05T23:59:59Z'),
        },
      ];
      const clampedEvidence = await readVesselReportEvidence({ id: 'teacher-a', role: UserRole.TEACHER }, 'rep-classed');
      expect(clampedEvidence.runs).toHaveLength(1);
      expect(clampedEvidence.runs[0]?.timeS).toBe(30);
      expect(clampedEvidence.runs[0]?.summary).toMatchObject({
        chunkCount: 1,
        controlCount: 30,
        lastTimeS: 30,
        windowClamped: true,
      });
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/data-governance/simulation-trace-cas');
    }
  });
});
