import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn(),
  confirmActLocalAccount: vi.fn(),
  tx: {
    $executeRaw: vi.fn(),
    account: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    school: {
      findFirst: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('@/lib/admin', () => ({
  requireAdminSession: mocks.requireAdminSession,
}));

vi.mock('@/lib/platform-access', () => ({
  platformAccountId: (issuer: string, subject: string) => `${issuer}|${subject}`,
  confirmActLocalAccount: mocks.confirmActLocalAccount,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: async (fn: (tx: typeof mocks.tx) => Promise<unknown>) => fn(mocks.tx),
  },
}));

import {
  SCHOOL_PREFIX_REGEX,
  SchoolIdentityError,
  buildLoginName,
  hasMutualPrefixConflict,
  isValidLoginNameForPrefix,
  normalizeSchoolPrefix,
  requireSchoolAdminOrProxy,
} from '@/lib/school-identity';
import { resolveLocalPlatformUser } from '@/lib/platform-local-account';

describe('school-identity core', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue(null);
    mocks.confirmActLocalAccount.mockResolvedValue(true);
    mocks.tx.account.findMany.mockResolvedValue([]);
    mocks.tx.school.findFirst.mockResolvedValue({ id: 'school-just', prefix: 'just' });
    mocks.tx.user.findFirst.mockResolvedValue(null);
    mocks.tx.user.findMany.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('validates school prefixes and strictly forbids underscores', () => {
    expect(SCHOOL_PREFIX_REGEX.test('hd')).toBe(true);
    expect(SCHOOL_PREFIX_REGEX.test('just2026')).toBe(true);
    expect(SCHOOL_PREFIX_REGEX.test('hd_edu')).toBe(false);
    expect(normalizeSchoolPrefix(' HD ')).toBe('hd');

    expect(() => normalizeSchoolPrefix('hd_1')).toThrowError(SchoolIdentityError);
    expect(() => normalizeSchoolPrefix('a')).toThrowError(SchoolIdentityError);
    expect(() => normalizeSchoolPrefix('a'.repeat(17))).toThrowError(SchoolIdentityError);
  });

  it('builds loginName as <prefix><memberId> with NO underscore and rejects underscores', () => {
    expect(buildLoginName('HD', '20240001')).toBe('hd20240001');
    expect(buildLoginName('zk', 'T2024-01')).toBe('zkt2024-01');
    expect(buildLoginName('hd', '20240001')).not.toContain('_');

    expect(() => buildLoginName('hd_x', '20240001')).toThrowError('下划线');
    expect(() => buildLoginName('hd', '2024_0001')).toThrowError('下划线');
    expect(() => buildLoginName('hd', 'user@example.com')).toThrowError(SchoolIdentityError);

    expect(isValidLoginNameForPrefix('hd20240001', 'hd')).toBe(true);
    expect(isValidLoginNameForPrefix('hd_20240001', 'hd')).toBe(false);
    expect(isValidLoginNameForPrefix('zk20240001', 'hd')).toBe(false);
  });

  it('detects mutual prefix ambiguity while allowing disjoint prefixes', () => {
    expect(hasMutualPrefixConflict('ab', ['abc', 'zk'])).toBe('abc');
    expect(hasMutualPrefixConflict('abc', ['ab', 'zk'])).toBe('ab');
    expect(hasMutualPrefixConflict('hd', ['just', 'zk'])).toBeNull();
  });

  it('authorizes admin session or ACT_SCHOOL_PROVISION_TOKEN bearer proxy', async () => {
    vi.stubEnv('ACT_SCHOOL_PROVISION_TOKEN', 'proxy-secret-token');

    const denied = await requireSchoolAdminOrProxy(new Request('http://localhost/api/admin/schools'));
    expect(denied).toBeNull();

    const wrongToken = await requireSchoolAdminOrProxy(new Request('http://localhost/api/admin/schools', {
      headers: { authorization: 'Bearer wrong-token' },
    }));
    expect(wrongToken).toBeNull();

    const proxyActor = await requireSchoolAdminOrProxy(new Request('http://localhost/api/admin/schools', {
      headers: {
        authorization: 'Bearer proxy-secret-token',
        'x-proxy-actor': 'campus-gateway',
      },
    }));
    expect(proxyActor).toEqual({
      actorId: 'proxy:campus-gateway',
      actorRole: 'PROXY',
      proxyActor: 'campus-gateway',
    });

    mocks.requireAdminSession.mockResolvedValue({ user: { id: 'admin-1', role: 'ADMIN' } });
    const adminActor = await requireSchoolAdminOrProxy(new Request('http://localhost/api/admin/schools'));
    expect(adminActor).toEqual({
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      proxyActor: null,
    });
  });

  it('binds pre-provisioned CENTRAL_OIDC campus student by authoritative studentNumber and never by name', async () => {
    mocks.tx.user.findMany.mockResolvedValueOnce([
      {
        id: 'pre-student-1',
        role: 'STUDENT',
        email: null,
        name: '张三',
        platformRoleVersion: null,
        loginName: null,
        authTrack: 'CENTRAL_OIDC',
        schoolId: 'school-just',
        mustChangePassword: false,
        school: { name: '江苏科技大学', prefix: 'just' },
      },
    ]);
    mocks.tx.user.update.mockResolvedValueOnce({
      id: 'pre-student-1',
      role: 'STUDENT',
      email: null,
      name: '张三',
      platformRoleVersion: null,
      loginName: 'just20240001',
      authTrack: 'CENTRAL_OIDC',
      schoolId: 'school-just',
      mustChangePassword: false,
      school: { name: '江苏科技大学', prefix: 'just' },
    });

    const user = await resolveLocalPlatformUser({
      issuer: 'https://auth.example/realms/platform',
      subject: 'sub-1',
      personId: 'person-1',
      sessionVersion: 1,
      provisioning: {
        displayName: '张三',
        rosterKind: 'student',
        initialRole: 'STUDENT',
        overrideRole: null,
        staffNumbers: [],
        studentNumbers: ['20240001'],
        localUserId: null,
      },
    });

    expect(user?.id).toBe('pre-student-1');
    expect(mocks.tx.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        schoolId: 'school-just',
        role: 'STUDENT',
        accounts: { none: { provider: 'platform' } },
      }),
    }));
    expect(mocks.tx.user.create).not.toHaveBeenCalled();
    expect(mocks.tx.account.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'pre-student-1',
        provider: 'platform',
        session_state: 'person-1',
      }),
    });
  });

  it('creates new CENTRAL_OIDC user with schoolId and non-underscored loginName when no existing user matches', async () => {
    mocks.tx.user.create.mockResolvedValueOnce({
      id: 'new-oidc-1',
      role: 'STUDENT',
      email: null,
      name: '李四',
      platformRoleVersion: null,
      loginName: 'just20240002',
      authTrack: 'CENTRAL_OIDC',
      schoolId: 'school-just',
      mustChangePassword: false,
      school: { name: '江苏科技大学', prefix: 'just' },
    });

    const user = await resolveLocalPlatformUser({
      issuer: 'https://auth.example/realms/platform',
      subject: 'sub-2',
      personId: 'person-2',
      sessionVersion: 1,
      provisioning: {
        displayName: '李四',
        rosterKind: 'student',
        initialRole: 'STUDENT',
        overrideRole: null,
        staffNumbers: [],
        studentNumbers: ['20240002'],
        localUserId: null,
      },
    });

    expect(user?.loginName).toBe('just20240002');
    expect(mocks.tx.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        schoolId: 'school-just',
        authTrack: 'CENTRAL_OIDC',
        loginName: 'just20240002',
        passwordHash: null,
      }),
    }));
  });
});
