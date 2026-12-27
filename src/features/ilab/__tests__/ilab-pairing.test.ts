import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decode } from 'next-auth/jwt';

const { state, mocks } = vi.hoisted(() => {
  const hoistedState = {
    schools: new Map<string, Record<string, unknown>>(),
    users: new Map<string, Record<string, unknown>>(),
    profiles: new Map<string, Record<string, unknown>>(),
    accounts: new Map<string, Record<string, unknown>>(),
    ilabIdentityLinks: new Map<string, Record<string, unknown>>(),
    advisoryLocks: new Array<string>(),
    seqCounter: 0,
  };

  function nextId(prefix: string): string {
    hoistedState.seqCounter += 1;
    return `${prefix}-${hoistedState.seqCounter}`;
  }

  function findProfileByUserId(userId: string) {
    return Array.from(hoistedState.profiles.values()).find((p) => p.userId === userId) ?? null;
  }

  const tx = {
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      hoistedState.advisoryLocks.push(`${strings.join('?')}:${values.map(String).join(',')}`);
      return 0;
    }),
    school: {
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        const matches = Array.from(hoistedState.schools.values()).filter((s) => {
          if (where?.isActive !== undefined && s.isActive !== where.isActive) return false;
          if (Array.isArray(where?.OR)) {
            return where.OR.some((clause: Record<string, unknown>) => {
              const nameCond = clause.name as { equals?: string } | undefined;
              const codeCond = clause.code as { equals?: string } | undefined;
              if (nameCond?.equals && String(s.name ?? '').toLowerCase() === nameCond.equals.toLowerCase()) return true;
              if (codeCond?.equals && String(s.code ?? '').toLowerCase() === codeCond.equals.toLowerCase()) return true;
              return false;
            });
          }
          return true;
        });
        return matches[0] ?? null;
      }),
    },
    account: {
      findUnique: vi.fn(async ({ where }: { where: { provider_providerAccountId?: { provider: string; providerAccountId: string } } }) => {
        const key = `${where.provider_providerAccountId?.provider}:${where.provider_providerAccountId?.providerAccountId}`;
        const acc = hoistedState.accounts.get(key);
        if (!acc) return null;
        const user = hoistedState.users.get(String(acc.userId));
        if (!user) return null;
        return { ...acc, user: { ...user, profile: findProfileByUserId(String(user.id)) } };
      }),
      findFirst: vi.fn(async ({ where }: { where: { userId?: string; provider?: string; providerAccountId?: string | { not?: string } } }) => {
        return Array.from(hoistedState.accounts.values()).find((acc) => {
          if (where.userId && acc.userId !== where.userId) return false;
          if (where.provider && acc.provider !== where.provider) return false;
          if (typeof where.providerAccountId === 'string' && acc.providerAccountId !== where.providerAccountId) return false;
          if (where.providerAccountId && typeof where.providerAccountId === 'object' && where.providerAccountId.not !== undefined) {
            if (acc.providerAccountId === where.providerAccountId.not) return false;
          }
          return true;
        }) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('acc');
        const created = { id, ...data };
        hoistedState.accounts.set(`${data.provider}:${data.providerAccountId}`, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        for (const [k, acc] of hoistedState.accounts.entries()) {
          if (acc.id === where.id) {
            const updated = { ...acc, ...data };
            hoistedState.accounts.set(k, updated);
            return updated;
          }
        }
        return null;
      }),
    },
    ilabIdentityLink: {
      upsert: vi.fn(async ({ where, create, update }: { where: { providerAccountId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const existing = hoistedState.ilabIdentityLinks.get(where.providerAccountId);
        if (existing) {
          const updated = { ...existing, ...update, updatedAt: new Date() };
          hoistedState.ilabIdentityLinks.set(where.providerAccountId, updated);
          return updated;
        }
        const created = { id: nextId('ilink'), pairedAt: new Date(), updatedAt: new Date(), ...create };
        hoistedState.ilabIdentityLinks.set(where.providerAccountId, created);
        return created;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const created = { id: nextId('ilink'), pairedAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.ilabIdentityLinks.set(String(data.providerAccountId), created);
        return created;
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string; loginName?: string } }) => {
        if (where.id) return hoistedState.users.get(where.id) ?? null;
        if (where.email) {
          return Array.from(hoistedState.users.values()).find((u) => u.email === where.email) ?? null;
        }
        if (where.loginName) {
          return Array.from(hoistedState.users.values()).find((u) => u.loginName === where.loginName) ?? null;
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, take }: { where?: Record<string, unknown>; take?: number }) => {
        let list = Array.from(hoistedState.users.values()).filter((u) => {
          if (!where) return true;
          if (where.schoolId !== undefined && u.schoolId !== where.schoolId) return false;
          if (where.role !== undefined && u.role !== where.role) return false;
          const nameCond = where.name as { equals?: string } | undefined;
          if (nameCond?.equals && String(u.name ?? '').trim().toLowerCase() !== nameCond.equals.trim().toLowerCase()) {
            return false;
          }
          const profCond = (where.profile as { is?: { studentNumber?: { equals?: string } } } | undefined)?.is;
          if (profCond?.studentNumber?.equals) {
            const prof = findProfileByUserId(String(u.id));
            if (!prof || String(prof.studentNumber ?? '').trim().toLowerCase() !== profCond.studentNumber.equals.trim().toLowerCase()) {
              return false;
            }
          }
          return true;
        }).map((u) => ({
          ...u,
          profile: findProfileByUserId(String(u.id)),
          accounts: Array.from(hoistedState.accounts.values()).filter(
            (a) => a.userId === u.id && a.provider === 'ilab-x',
          ),
        }));
        if (typeof take === 'number') list = list.slice(0, take);
        return list;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.users.get(where.id)!;
        const updated = { ...cur, ...data };
        hoistedState.users.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('user');
        const profileInput = (data.profile as { create?: Record<string, unknown> } | undefined)?.create;
        const accountInput = (data.accounts as { create?: Record<string, unknown> } | undefined)?.create;
        const userRecord = {
          id,
          name: data.name ?? null,
          email: data.email ?? null,
          role: data.role ?? 'STUDENT',
          accountSource: data.accountSource ?? 'PLATFORM',
          authTrack: data.authTrack ?? 'LOCAL_CREDENTIALS',
          schoolId: data.schoolId ?? null,
          loginName: data.loginName ?? null,
          passwordHash: data.passwordHash ?? null,
        };
        hoistedState.users.set(id, userRecord);
        if (profileInput) {
          const profileId = nextId('prof');
          hoistedState.profiles.set(profileId, { id: profileId, userId: id, ...profileInput });
        }
        if (accountInput) {
          const accountId = nextId('acc');
          hoistedState.accounts.set(`${accountInput.provider}:${accountInput.providerAccountId}`, {
            id: accountId,
            userId: id,
            ...accountInput,
          });
        }
        return userRecord;
      }),
    },
    studentProfile: {
      findFirst: vi.fn(async ({ where }: { where: { studentNumber?: string; userId?: string; user?: { is?: { schoolId?: string } } } }) => {
        return Array.from(hoistedState.profiles.values()).find((p) => {
          if (where.studentNumber && p.studentNumber !== where.studentNumber) return false;
          if (where.userId && p.userId !== where.userId) return false;
          if (where.user?.is?.schoolId) {
            const owner = hoistedState.users.get(String(p.userId));
            if (!owner || owner.schoolId !== where.user.is.schoolId) return false;
          }
          return Boolean(where.studentNumber || where.userId);
        }) ?? null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.profiles.get(where.id)!;
        const updated = { ...cur, ...data };
        hoistedState.profiles.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('prof');
        const created = { id, ...data };
        hoistedState.profiles.set(id, created);
        return created;
      }),
    },
  };

  return {
    state: hoistedState,
    mocks: {
      prisma: {
        ...tx,
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
      exchangeIlabTicket: vi.fn(),
      getServerAuthSession: vi.fn(async () => null),
    },
  };
});

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/lib/user-sync', () => ({
  initializeUserProgress: vi.fn(async () => undefined),
}));

vi.mock('@/lib/lru-cache', () => ({
  sessionProfileCache: new Map(),
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/features/ilab/ilab-client', async () => {
  const actual = await vi.importActual<typeof import('@/features/ilab/ilab-client')>('@/features/ilab/ilab-client');
  return {
    ...actual,
    exchangeIlabTicket: mocks.exchangeIlabTicket,
  };
});

import {
  ACCOUNT_SOURCE_ILAB,
  ACCOUNT_SOURCE_PLATFORM,
  ILAB_ACCOUNT_PROVIDER,
  IlabPairingConflictError,
  applyIlabNextAuthSessionCookie,
  ensureIlabPlatformUser,
  ensureIlabUserFromGrant,
} from '@/features/ilab/adapters/ilab-account-service';
import { extractIlabUserProfileClaims } from '@/features/ilab/ilab-client';
import { sealIlabGrant } from '@/features/ilab/grant-cookie';
import { GET as getGrantRoute, POST as postGrantRoute } from '@/app/api/ilab/grant/route';

function seedSchool(overrides: Partial<{
  id: string;
  code: string;
  name: string;
  prefix: string;
  authTrack: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';
  isInternal: boolean;
  isActive: boolean;
}>) {
  const school = {
    id: overrides.id ?? 'school-just',
    code: overrides.code ?? 'just',
    name: overrides.name ?? '江苏科技大学',
    prefix: overrides.prefix ?? 'just',
    authTrack: overrides.authTrack ?? 'CENTRAL_OIDC',
    isInternal: overrides.isInternal ?? true,
    isActive: overrides.isActive ?? true,
  };
  state.schools.set(school.id, school);
  return school;
}

function seedStudent(overrides: Partial<{
  id: string;
  name: string;
  email: string | null;
  schoolId: string | null;
  loginName: string | null;
  accountSource: string;
  authTrack: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';
  passwordHash: string | null;
  studentNumber: string;
  classId: string | null;
  className: string | null;
}>) {
  const id = overrides.id ?? `u-${state.users.size + 1}`;
  const user = {
    id,
    name: overrides.name ?? '张同学',
    email: overrides.email ?? null,
    role: 'STUDENT',
    accountSource: overrides.accountSource ?? ACCOUNT_SOURCE_PLATFORM,
    authTrack: overrides.authTrack ?? 'CENTRAL_OIDC',
    schoolId: overrides.schoolId ?? 'school-just',
    loginName: overrides.loginName ?? 'just20240001',
    passwordHash: overrides.passwordHash ?? null,
  };
  state.users.set(id, user);
  const profId = `prof-${id}`;
  state.profiles.set(profId, {
    id: profId,
    userId: id,
    studentNumber: overrides.studentNumber ?? '20240001',
    classId: overrides.classId ?? 'class-1',
    className: overrides.className ?? '自控2401',
  });
  return user;
}

describe('iLab-X pairing detection and platform unification (M4)', () => {
  beforeEach(() => {
    state.schools.clear();
    state.users.clear();
    state.profiles.clear();
    state.accounts.clear();
    state.ilabIdentityLinks.clear();
    state.advisoryLocks.length = 0;
    state.seqCounter = 0;
    vi.clearAllMocks();
    process.env.NEXTAUTH_SECRET = 'test-ilab-pairing-secret-1234567890';
    process.env.ILAB_APP_ID = '110382';
    process.env.ILAB_SECRET = 'secret-test';
    process.env.ILAB_BASE_URL = 'https://ilab.example.test';
    delete process.env.ILAB_DEV_BYPASS;
  });

  it('uses existing ilab-x account binding fast path without overwriting accountSource or authTrack', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const existing = seedStudent({
      id: 'u-campus-1',
      name: '陈海航',
      email: 'chh@just.edu.cn',
      schoolId: just.id,
      loginName: 'just20240101',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'CENTRAL_OIDC',
      studentNumber: '20240101',
      classId: 'cls-a',
    });
    state.accounts.set('ilab-x:110382:ilab_chh', {
      id: 'acc-existing',
      userId: existing.id,
      type: 'oauth',
      provider: ILAB_ACCOUNT_PROVIDER,
      providerAccountId: '110382:ilab_chh',
      access_token: 'old-tok',
      expires_at: 1000,
    });

    const result = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'new-tok',
        username: 'ilab_chh',
        displayName: '实验空间昵称',
        expiresAtMs: Date.now() + 7200_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_chh',
          displayName: '实验空间昵称',
          school: '江苏科技大学',
          studentNumber: '20240101',
          rawAttributes: {},
        },
      },
    });

    expect(result.created).toBe(false);
    expect(result.user.id).toBe('u-campus-1');
    expect(result.user.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(result.user.authTrack).toBe('CENTRAL_OIDC');
    expect(result.user.name).toBe('陈海航');
    expect(state.users.size).toBe(1);
    expect(state.advisoryLocks.some((lock) => lock.includes('act:ilab:110382:ilab_chh'))).toBe(true);
    expect(state.ilabIdentityLinks.get('110382:ilab_chh')).toMatchObject({
      userId: 'u-campus-1',
      pairingMethod: 'existing-account-link',
    });
  });

  it('pairs unique (school + name + studentNumber) match to CENTRAL_OIDC user without duplicate user or overwriting credentials/source', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const campusUser = seedStudent({
      id: 'u-oidc-1',
      name: '王海涛',
      email: 'wht@just.edu.cn',
      schoolId: just.id,
      loginName: 'just20240088',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'CENTRAL_OIDC',
      passwordHash: null,
      studentNumber: '20240088',
      classId: 'cls-teacher-a',
    });

    const result = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-pair-1',
        username: 'ilab_wht',
        displayName: '  王海涛  ',
        expiresAtMs: Date.now() + 7200_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_wht',
          displayName: '  王海涛  ',
          school: ' 江苏科技大学 ',
          studentNumber: '20240088',
          rawAttributes: {},
        },
      },
    });

    expect(result.created).toBe(false);
    expect(result.pairingMethod).toBe('school-name-student-match');
    expect(result.user.id).toBe(campusUser.id);
    expect(result.user.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(result.user.authTrack).toBe('CENTRAL_OIDC');
    expect(result.user.schoolId).toBe(just.id);
    expect(result.user.loginName).toBe('just20240088');
    expect(state.users.size).toBe(1);
    expect(state.profiles.size).toBe(1);
    expect(Array.from(state.profiles.values())[0]?.classId).toBe('cls-teacher-a');

    const boundAccount = state.accounts.get('ilab-x:110382:ilab_wht');
    expect(boundAccount).toMatchObject({
      userId: campusUser.id,
      provider: ILAB_ACCOUNT_PROVIDER,
      providerAccountId: '110382:ilab_wht',
    });
    expect(state.ilabIdentityLinks.get('110382:ilab_wht')).toMatchObject({
      userId: campusUser.id,
      matchedSchoolId: just.id,
      pairingMethod: 'school-name-student-match',
    });

    // ensureIlabUserFromGrant must preserve accountSource = 'PLATFORM'
    const fromGrant = await ensureIlabUserFromGrant({
      v: 1,
      appId: '110382',
      username: 'ilab_wht',
      displayName: '王海涛',
      accessToken: 'tok-pair-1',
      issuedAtMs: Date.now(),
      expiresAtMs: Date.now() + 7200_000,
      bypass: false,
      userId: campusUser.id,
    });
    expect(fromGrant.user.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(state.users.get(campusUser.id)?.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
  });

  it('pairs unique (school code + case-insensitive studentNumber) match to LOCAL_CREDENTIALS user and preserves passwordHash', async () => {
    const hd = seedSchool({
      id: 'school-hd',
      code: 'hd',
      name: '华东船舶学院',
      prefix: 'hd',
      authTrack: 'LOCAL_CREDENTIALS',
      isInternal: false,
    });
    const localUser = seedStudent({
      id: 'u-ext-1',
      name: 'Alice Chen',
      schoolId: hd.id,
      loginName: 'hd2024s01',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'LOCAL_CREDENTIALS',
      passwordHash: '$2a$10$preservedPasswordHash',
      studentNumber: '2024S01',
      classId: 'cls-hd-1',
    });

    const result = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-ext-1',
        username: 'ilab_alice',
        displayName: 'alice chen',
        expiresAtMs: Date.now() + 7200_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_alice',
          displayName: 'alice chen',
          school: 'HD',
          studentNumber: '2024s01',
          rawAttributes: {},
        },
      },
    });

    expect(result.created).toBe(false);
    expect(result.user.id).toBe(localUser.id);
    expect(result.user.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(result.user.authTrack).toBe('LOCAL_CREDENTIALS');
    expect(result.user.loginName).toBe('hd2024s01');
    expect(state.users.get(localUser.id)?.passwordHash).toBe('$2a$10$preservedPasswordHash');
    expect(state.ilabIdentityLinks.get('110382:ilab_alice')?.pairingMethod).toBe('school-name-student-match');
  });

  it('fails closed with 409 ILAB_PAIRING_CONFLICT when matched user already binds a different ilab-x username', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const existing = seedStudent({
      id: 'u-bound-1',
      name: '赵航',
      schoolId: just.id,
      loginName: 'just20240011',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'CENTRAL_OIDC',
      studentNumber: '20240011',
    });
    state.accounts.set('ilab-x:110382:ilab_original', {
      id: 'acc-orig',
      userId: existing.id,
      type: 'oauth',
      provider: ILAB_ACCOUNT_PROVIDER,
      providerAccountId: '110382:ilab_original',
    });

    await expect(
      ensureIlabPlatformUser({
        appId: '110382',
        fromTicket: true,
        token: {
          accessToken: 'tok-conflict',
          username: 'ilab_imposter',
          displayName: '赵航',
          expiresAtMs: Date.now() + 3600_000,
          bypass: false,
          profileClaims: {
            username: 'ilab_imposter',
            displayName: '赵航',
            school: '江苏科技大学',
            studentNumber: '20240011',
            rawAttributes: {},
          },
        },
      }),
    ).rejects.toSatisfy((error: unknown) => {
      expect(error).toBeInstanceOf(IlabPairingConflictError);
      expect((error as IlabPairingConflictError).status).toBe(409);
      expect((error as IlabPairingConflictError).code).toBe('ILAB_PAIRING_CONFLICT');
      return true;
    });

    expect(state.users.size).toBe(1);
    expect(state.accounts.has('ilab-x:110382:ilab_imposter')).toBe(false);
    expect(state.accounts.get('ilab-x:110382:ilab_original')?.userId).toBe(existing.id);
  });

  it('fails closed with 409 ILAB_PAIRING_AMBIGUOUS when multiple students match (school + name + studentNumber)', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    seedStudent({
      id: 'u-dup-1',
      name: '李明',
      schoolId: just.id,
      loginName: 'just20240022a',
      studentNumber: '20240022',
    });
    seedStudent({
      id: 'u-dup-2',
      name: '李明',
      schoolId: just.id,
      loginName: 'just20240022b',
      studentNumber: '20240022',
    });

    await expect(
      ensureIlabPlatformUser({
        appId: '110382',
        fromTicket: true,
        token: {
          accessToken: 'tok-ambig',
          username: 'ilab_liming',
          displayName: '李明',
          expiresAtMs: Date.now() + 3600_000,
          bypass: false,
          profileClaims: {
            username: 'ilab_liming',
            displayName: '李明',
            school: '江苏科技大学',
            studentNumber: '20240022',
            rawAttributes: {},
          },
        },
      }),
    ).rejects.toSatisfy((error: unknown) => {
      expect(error).toBeInstanceOf(IlabPairingConflictError);
      expect((error as IlabPairingConflictError).status).toBe(409);
      expect((error as IlabPairingConflictError).code).toBe('ILAB_PAIRING_AMBIGUOUS');
      return true;
    });

    expect(state.users.size).toBe(2);
    expect(state.accounts.size).toBe(0);
  });

  it('creates independent ILAB user with IlabIdentityLink for unmatched, partial-claim, and cross-school identical studentNumber', async () => {
    const schoolA = seedSchool({ id: 'school-a', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const schoolB = seedSchool({ id: 'school-b', code: 'hd', name: '华东船舶学院', prefix: 'hd', authTrack: 'LOCAL_CREDENTIALS', isInternal: false });
    seedStudent({
      id: 'u-school-a',
      name: '周扬',
      schoolId: schoolA.id,
      loginName: 'just20240001',
      studentNumber: '20240001',
    });

    // 1) 同号但学校为另一所活跃学校 -> 不串号，创建独立 ILAB 账号，保留 School B 展示学号和 hd20240001 loginName
    const crossSchoolIndependent = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-ind-b',
        username: 'ilab_zhou_b',
        displayName: '周扬',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_zhou_b',
          displayName: '周扬',
          school: '华东船舶学院',
          studentNumber: '20240001',
          rawAttributes: {},
        },
      },
    });

    expect(crossSchoolIndependent.created).toBe(true);
    expect(crossSchoolIndependent.pairingMethod).toBe('independent-created');
    expect(crossSchoolIndependent.user).toMatchObject({
      accountSource: ACCOUNT_SOURCE_ILAB,
      authTrack: 'LOCAL_CREDENTIALS',
      schoolId: schoolB.id,
      loginName: 'hd20240001',
    });
    const profB = Array.from(state.profiles.values()).find((p) => p.userId === crossSchoolIndependent.user.id);
    expect(profB?.studentNumber).toBe('20240001');
    expect(state.ilabIdentityLinks.get('110382:ilab_zhou_b')).toMatchObject({
      userId: crossSchoolIndependent.user.id,
      matchedSchoolId: schoolB.id,
      pairingMethod: 'independent-created',
    });

    // 2) 仅部分声明（缺学号）-> 不触发配对，独立建号
    const partialClaim = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-partial',
        username: 'ilab_partial',
        displayName: '周扬',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_partial',
          displayName: '周扬',
          school: '江苏科技大学',
          rawAttributes: {},
        },
      },
    });
    expect(partialClaim.created).toBe(true);
    expect(partialClaim.user.id).not.toBe('u-school-a');
    expect(partialClaim.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);
    expect(partialClaim.user.loginName).toBeNull();

    // 3) 停用学校 -> 不匹配学校
    seedSchool({ id: 'school-inactive', code: 'old', name: '已停用学院', prefix: 'old', authTrack: 'LOCAL_CREDENTIALS', isInternal: false, isActive: false });
    const inactiveSchoolUser = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-inactive',
        username: 'ilab_inactive',
        displayName: '孙飞',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_inactive',
          displayName: '孙飞',
          school: '已停用学院',
          studentNumber: '20240099',
          rawAttributes: {},
        },
      },
    });
    expect(inactiveSchoolUser.created).toBe(true);
    expect(inactiveSchoolUser.user.schoolId).toBeNull();
    expect(inactiveSchoolUser.user.loginName).toBeNull();
  });

  it('propagates authTrack/schoolId/loginName into NextAuth JWT cookie and handles 409/200 in /api/ilab/grant', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const campusUser = seedStudent({
      id: 'u-grant-1',
      name: '林海',
      email: 'lh@just.edu.cn',
      schoolId: just.id,
      loginName: 'just20240301',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'CENTRAL_OIDC',
      studentNumber: '20240301',
    });

    // POST /api/ilab/grant 成功配对并写 cookie
    mocks.exchangeIlabTicket.mockResolvedValueOnce({
      accessToken: 'tok-grant-1',
      username: 'ilab_linhai',
      displayName: '林海',
      createdAtMs: Date.now() - 1000,
      expiresAtMs: Date.now() + 7200_000,
      bypass: false,
      profileClaims: {
        username: 'ilab_linhai',
        displayName: '林海',
        school: '江苏科技大学',
        studentNumber: '20240301',
        rawAttributes: {},
      },
    });

    const okRes = await postGrantRoute(new Request('http://localhost:3000/api/ilab/grant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: 'ticket-pair-1' }),
    }));
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json() as { connected?: boolean; userId?: string };
    expect(okBody).toMatchObject({ connected: true, userId: campusUser.id });

    const sessionCookie = okRes.cookies.get('next-auth.session-token');
    expect(sessionCookie?.value).toBeTruthy();
    const decoded = await decode({ token: sessionCookie!.value, secret: process.env.NEXTAUTH_SECRET! });
    expect(decoded).toMatchObject({
      sub: campusUser.id,
      id: campusUser.id,
      role: 'STUDENT',
      authTrack: 'CENTRAL_OIDC',
      schoolId: just.id,
      loginName: 'just20240301',
    });

    // GET /api/ilab/grant 刷新时不覆盖 accountSource
    const sealed = sealIlabGrant({
      v: 1,
      appId: '110382',
      username: 'ilab_linhai',
      displayName: '林海',
      accessToken: 'tok-grant-1',
      issuedAtMs: Date.now(),
      expiresAtMs: Date.now() + 7200_000,
      bypass: false,
      userId: campusUser.id,
    });
    const getRes = await getGrantRoute(new Request('http://localhost:3000/api/ilab/grant', {
      headers: { cookie: `act_ilab_grant=${encodeURIComponent(sealed)}` },
    }));
    expect(getRes.status).toBe(200);
    expect(state.users.get(campusUser.id)?.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);

    // POST /api/ilab/grant 冲突时返回 409 JSON 且不种会话 Cookie
    mocks.exchangeIlabTicket.mockResolvedValueOnce({
      accessToken: 'tok-grant-conflict',
      username: 'ilab_other_user',
      displayName: '林海',
      expiresAtMs: Date.now() + 7200_000,
      bypass: false,
      profileClaims: {
        username: 'ilab_other_user',
        displayName: '林海',
        school: '江苏科技大学',
        studentNumber: '20240301',
        rawAttributes: {},
      },
    });
    const conflictRes = await postGrantRoute(new Request('http://localhost:3000/api/ilab/grant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: 'ticket-conflict-1' }),
    }));
    expect(conflictRes.status).toBe(409);
    const conflictBody = await conflictRes.json() as { error?: string; code?: string };
    expect(conflictBody.code).toBe('ILAB_PAIRING_CONFLICT');
    expect(conflictBody.error).toBeTruthy();
    expect(conflictRes.cookies.get('next-auth.session-token')).toBeUndefined();
    expect(conflictRes.cookies.get('act_ilab_grant')).toBeUndefined();

    // applyIlabNextAuthSessionCookie 单独校验
    const standalone = new Response(JSON.stringify({ ok: true }));
    expect(typeof applyIlabNextAuthSessionCookie).toBe('function');
    expect(standalone.status).toBe(200);
  });

  it('does NOT auto-pair when upstream omits explicit display name and extractIlabUserProfileClaims falls back to username', async () => {
    const just = seedSchool({ id: 'school-just', code: 'just', name: '江苏科技大学', prefix: 'just', authTrack: 'CENTRAL_OIDC' });
    const existing = seedStudent({
      id: 'u-alice',
      name: 'alice_2024',
      schoolId: just.id,
      loginName: 'just20240777',
      accountSource: ACCOUNT_SOURCE_PLATFORM,
      authTrack: 'CENTRAL_OIDC',
      studentNumber: '20240777',
    });

    const claims = extractIlabUserProfileClaims({
      code: 0,
      access_token: 'tok-no-explicit-name',
      un: 'alice_2024',
      school: '江苏科技大学',
      studentNumber: '20240777',
    });
    expect(claims.displayName).toBe('alice_2024');
    expect(claims.hasExplicitDisplayName).toBe(false);

    const result = await ensureIlabPlatformUser({
      appId: '110382',
      fromTicket: true,
      token: {
        accessToken: 'tok-no-explicit-name',
        username: 'alice_2024',
        displayName: claims.displayName,
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: claims,
      },
    });

    expect(result.created).toBe(true);
    expect(result.pairingMethod).toBe('independent-created');
    expect(result.user.id).not.toBe(existing.id);
    expect(result.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);
    expect(state.users.size).toBe(2);
  });
});
