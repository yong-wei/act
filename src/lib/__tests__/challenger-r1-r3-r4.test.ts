import { NextRequest } from 'next/server';
import { AuthTrack, UserRole } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const state = vi.hoisted(() => ({
  schools: new Array<Record<string, unknown>>(),
  users: new Map<string, Record<string, unknown>>(),
  classes: new Map<string, Record<string, unknown>>(),
  profiles: new Map<string, Record<string, unknown>>(),
  accounts: new Map<string, Record<string, unknown>>(),
  ilabIdentityLinks: new Map<string, Record<string, unknown>>(),
  enrollmentWindows: new Array<Record<string, unknown>>(),
  advisoryLocks: new Array<string>(),
  seq: 0,
  concurrentSchoolToInjectOnCreate: null as Record<string, unknown> | null,
}));

const mocks = vi.hoisted(() => {
  const tx = {
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      state.advisoryLocks.push(`${strings.join('?')}:${values.map(String).join(',')}`);
      return 0;
    }),
    school: {
      findMany: vi.fn(async () => [...state.schools]),
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return state.schools.find((s) => {
          if (where?.isActive !== undefined && s.isActive !== where.isActive) return false;
          if (Array.isArray(where?.OR)) {
            return where.OR.some((clause: Record<string, unknown>) => {
              const nameEq = (clause.name as { equals?: string } | undefined)?.equals;
              const codeEq = (clause.code as { equals?: string } | undefined)?.equals;
              if (nameEq && String(s.name).toLowerCase() === nameEq.toLowerCase()) return true;
              if (codeEq && String(s.code).toLowerCase() === codeEq.toLowerCase()) return true;
              return false;
            });
          }
          return true;
        }) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        if (state.concurrentSchoolToInjectOnCreate) {
          state.schools.push(state.concurrentSchoolToInjectOnCreate);
          state.concurrentSchoolToInjectOnCreate = null;
        }
        state.seq += 1;
        const created = {
          id: `school-${state.seq}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { users: 0, classes: 0 },
          ...data,
        };
        state.schools.push(created);
        return created;
      }),
    },
    user: {
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        if (where?.id) {
          const u = state.users.get(String(where.id));
          if (!u) return null;
          if (where.role && u.role !== where.role) return null;
          return u;
        }
        return null;
      }),
      findUnique: vi.fn(async ({ where }: { where?: { id?: string; email?: string; loginName?: string } }) => {
        if (where?.id) return state.users.get(where.id) ?? null;
        if (where?.email) return Array.from(state.users.values()).find((u) => u.email === where.email) ?? null;
        if (where?.loginName) return Array.from(state.users.values()).find((u) => u.loginName === where.loginName) ?? null;
        return null;
      }),
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return Array.from(state.users.values())
          .filter((u) => {
            if (where?.schoolId && u.schoolId !== where.schoolId) return false;
            if (where?.role && u.role !== where.role) return false;
            const nameEq = (where?.name as { equals?: string } | undefined)?.equals;
            if (nameEq && String(u.name ?? '').toLowerCase() !== nameEq.toLowerCase()) return false;
            const stuNoEq = (where?.profile as { is?: { studentNumber?: { equals?: string } } } | undefined)
              ?.is?.studentNumber?.equals;
            if (stuNoEq) {
              const prof = state.profiles.get(String(u.id));
              if (!prof || String(prof.studentNumber ?? '').toLowerCase() !== stuNoEq.toLowerCase()) return false;
            }
            return true;
          })
          .map((u) => ({
            ...u,
            profile: state.profiles.get(String(u.id)) ?? null,
            accounts: Array.from(state.accounts.values()).filter(
              (a) => a.userId === u.id && a.provider === 'ilab-x',
            ),
          }));
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = state.users.get(where.id) ?? { id: where.id };
        const updated = { ...cur, ...data };
        state.users.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.seq += 1;
        const id = `user-${state.seq}`;
        const userRecord = { id, ...data };
        state.users.set(id, userRecord);
        const profileCreate = (data.profile as { create?: Record<string, unknown> } | undefined)?.create;
        if (profileCreate) {
          state.profiles.set(id, { id: `prof-${id}`, userId: id, ...profileCreate });
        }
        return userRecord;
      }),
    },
    class: {
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        const cls = where?.id ? state.classes.get(String(where.id)) ?? null : null;
        if (!cls) return null;
        if (where?.teacherId && cls.teacherId !== where.teacherId) return null;
        return cls;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.seq += 1;
        const created = {
          id: `class-${state.seq}`,
          isActive: true,
          schoolId: null,
          ...data,
        };
        state.classes.set(String(created.id), created);
        return created;
      }),
    },
    studentProfile: {
      findFirst: vi.fn(async () => null),
      findUnique: vi.fn(async ({ where }: { where: { userId: string } }) => state.profiles.get(where.userId) ?? null),
      upsert: vi.fn(async ({ where, update, create }: { where: { userId: string }; update: Record<string, unknown>; create: Record<string, unknown> }) => {
        const existing = state.profiles.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `prof-${where.userId}`, ...create };
        state.profiles.set(where.userId, next);
        return next;
      }),
    },
    classEnrollmentWindow: {
      findMany: vi.fn(async ({ where }: { where?: { studentUserId?: string; status?: string; leftAt?: null } }) => {
        return state.enrollmentWindows.filter((w) => {
          if (where?.studentUserId && w.studentUserId !== where.studentUserId) return false;
          if (where?.status && w.status !== where.status) return false;
          if (where?.leftAt === null && w.leftAt !== null) return false;
          return true;
        });
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.seq += 1;
        const created = { id: `win-${state.seq}`, ...data };
        state.enrollmentWindows.push(created);
        return created;
      }),
    },
    account: {
      findUnique: vi.fn(async () => null),
      findFirst: vi.fn(async () => null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.seq += 1;
        const created = { id: `acc-${state.seq}`, ...data };
        state.accounts.set(`${data.provider}:${data.providerAccountId}`, created);
        return created;
      }),
    },
    ilabIdentityLink: {
      upsert: vi.fn(async () => ({})),
      create: vi.fn(async () => ({})),
    },
  };

  return {
    getServerSession: vi.fn(),
    requireAdminSession: vi.fn(),
    persistAdminOperationLedger: vi.fn(async () => undefined),
    requestCumulativeLearnerReconciliation: vi.fn(async () => 1),
    initializeUserProgress: vi.fn(async () => undefined),
    tx,
    prisma: {
      ...tx,
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    },
  };
});

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/admin', () => ({
  requireAdminSession: mocks.requireAdminSession,
}));

vi.mock('@/lib/admin-operation-ledger-runtime', () => ({
  persistAdminOperationLedger: mocks.persistAdminOperationLedger,
}));

vi.mock('@/lib/data-governance/cumulative-snapshot-jobs', () => ({
  requestCumulativeLearnerReconciliation: mocks.requestCumulativeLearnerReconciliation,
}));

vi.mock('@/lib/user-sync', () => ({
  initializeUserProgress: mocks.initializeUserProgress,
}));

vi.mock('@/lib/lru-cache', () => ({
  sessionProfileCache: new Map(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

import { POST as createSchool } from '@/app/api/admin/schools/route';
import { POST as addStudentToClass } from '@/app/api/teacher/classes/[classId]/students/route';
import { createTeacherDefaultClassService } from '@/lib/teacher-default-class-service';
import { extractIlabUserProfileClaims } from '@/features/ilab/ilab-client';
import { ACCOUNT_SOURCE_ILAB, ensureIlabPlatformUser } from '@/features/ilab/adapters/ilab-account-service';

describe('Challenger R1/R3/R4 boundary & isolation regression probes', () => {
  beforeEach(() => {
    state.schools.length = 0;
    state.users.clear();
    state.classes.clear();
    state.profiles.clear();
    state.accounts.clear();
    state.ilabIdentityLinks.clear();
    state.enrollmentWindows.length = 0;
    state.advisoryLocks.length = 0;
    state.seq = 0;
    state.concurrentSchoolToInjectOnCreate = null;
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue({ user: { id: 'admin-1', role: 'ADMIN' } });
  });

  it('BUG-1: teacherDefaultClassService.createClass must inherit teacher.schoolId so cross-school student add is blocked', async () => {
    state.schools.push(
      { id: 'school-hd', code: 'hd', name: '海大合作学院', prefix: 'hd', authTrack: AuthTrack.LOCAL_CREDENTIALS, isActive: true },
      { id: 'school-zk', code: 'zk', name: '中科合作学院', prefix: 'zk', authTrack: AuthTrack.LOCAL_CREDENTIALS, isActive: true },
    );
    state.users.set('teacher-hd-1', {
      id: 'teacher-hd-1',
      name: '海大教师',
      role: UserRole.TEACHER,
      schoolId: 'school-hd',
      defaultTeachingClassId: null,
    });
    state.users.set('student-zk-1', {
      id: 'student-zk-1',
      name: '中科学生',
      role: UserRole.STUDENT,
      schoolId: 'school-zk',
      loginName: 'zk20240001',
    });
    state.profiles.set('student-zk-1', {
      id: 'prof-zk-1',
      userId: 'student-zk-1',
      studentNumber: '20240001',
      classId: null,
    });

    const service = createTeacherDefaultClassService(mocks.prisma as never);
    const createdClass = await service.createClass({
      teacherId: 'teacher-hd-1',
      name: '海大自控2401',
      code: 'HD2401',
    });

    // Newly created class must bind to teacher's schoolId
    expect(createdClass.schoolId).toBe('school-hd');

    // Cross-school enrollment of student-zk-1 into teacher-hd-1's newly created class must fail with 403
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-hd-1', role: 'TEACHER' },
    });
    const addRes = await addStudentToClass(
      new Request(`http://localhost/api/teacher/classes/${createdClass.id}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'student-zk-1' }),
      }),
      { params: Promise.resolve({ classId: createdClass.id }) },
    );

    expect(addRes.status).toBe(403);
  });

  it('BUG-2: POST /api/admin/schools must check mutual prefix conflict inside a locked transaction to reject concurrent ab vs abc overlap with 409', async () => {
    // Simulate another request committing prefix "ab" right after the pre-transaction findMany
    state.concurrentSchoolToInjectOnCreate = {
      id: 'school-ab',
      code: 'ab',
      name: 'School AB',
      prefix: 'ab',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      isInternal: false,
      isActive: true,
    };

    const res = await createSchool(
      new NextRequest('http://localhost/api/admin/schools', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code: 'abc',
          name: 'School ABC',
          prefix: 'abc',
          authTrack: 'LOCAL_CREDENTIALS',
        }),
      }),
    );

    expect(res.status).toBe(409);
    const body = await res.json() as { code?: string };
    expect(body.code).toBe('PREFIX_AMBIGUITY_CONFLICT');
  });

  it('BUG-3: ensureIlabPlatformUser must NOT auto-pair when upstream iLab payload omits displayName and extractIlabUserProfileClaims falls back to username', async () => {
    state.schools.push({
      id: 'school-just',
      code: 'just',
      name: '江苏科技大学',
      prefix: 'just',
      authTrack: AuthTrack.CENTRAL_OIDC,
      isInternal: true,
      isActive: true,
    });
    state.users.set('student-alice', {
      id: 'student-alice',
      name: 'alice',
      role: UserRole.STUDENT,
      schoolId: 'school-just',
      loginName: 'just20240001',
      accountSource: 'PLATFORM',
      authTrack: AuthTrack.CENTRAL_OIDC,
    });
    state.profiles.set('student-alice', {
      id: 'prof-alice',
      userId: 'student-alice',
      studentNumber: '20240001',
    });

    // Upstream iLab response only provides (school + studentNumber + username), omitting `dis`/`displayName`/`name`
    const claims = extractIlabUserProfileClaims({
      code: 0,
      access_token: 'tok-no-name',
      un: 'alice',
      school: 'just',
      studentNumber: '20240001',
    });

    const result = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-no-name',
        username: 'alice',
        displayName: claims.displayName,
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: claims,
      },
    });

    // Missing `name` (one of the 3 pairing fields) MUST NOT auto-pair to existing student-alice
    expect(result.created).toBe(true);
    expect(result.pairingMethod).toBe('independent-created');
    expect(result.user.id).not.toBe('student-alice');
    expect(result.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);
  });
});
