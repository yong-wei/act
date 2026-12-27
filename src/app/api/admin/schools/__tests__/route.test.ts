import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn(),
  hash: vi.fn(),
  initializeUserProgress: vi.fn(),
  persistAdminOperationLedger: vi.fn(),
  prisma: {
    $executeRaw: vi.fn(),
    school: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/admin', () => ({
  requireAdminSession: mocks.requireAdminSession,
}));

vi.mock('bcryptjs', () => ({
  hash: mocks.hash,
}));

vi.mock('@/lib/user-sync', () => ({
  initializeUserProgress: mocks.initializeUserProgress,
}));

vi.mock('@/lib/admin-operation-ledger-runtime', () => ({
  persistAdminOperationLedger: mocks.persistAdminOperationLedger,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

import { GET as listSchools, POST as createSchool } from '../route';
import { PATCH as updateSchool } from '../[schoolId]/route';
import { POST as createUser } from '../../users/route';
import { PATCH as patchUser, DELETE as deleteUser } from '../../users/[id]/route';
import { PATCH as patchUserPassword } from '../../users/[id]/password/route';

describe('Admin schools & dual-track local user management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdminSession.mockResolvedValue({ user: { id: 'admin-1', role: 'ADMIN' } });
    mocks.hash.mockResolvedValue('hashed-pw');
    mocks.persistAdminOperationLedger.mockResolvedValue(undefined);
    mocks.prisma.$transaction.mockImplementation(async (fn: (tx: typeof mocks.prisma) => Promise<unknown>) => fn(mocks.prisma));
    mocks.prisma.school.findMany.mockResolvedValue([]);
    mocks.prisma.user.findFirst.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('requires admin or proxy token for GET and POST /api/admin/schools', async () => {
    mocks.requireAdminSession.mockResolvedValue(null);

    const getRes = await listSchools(new NextRequest('http://localhost/api/admin/schools'));
    expect(getRes.status).toBe(401);

    const postRes = await createSchool(new NextRequest('http://localhost/api/admin/schools', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'hd', name: '海大', prefix: 'hd' }),
    }));
    expect(postRes.status).toBe(401);
  });

  it('allows proxy bearer token to create an external school without underscore prefix', async () => {
    vi.stubEnv('ACT_SCHOOL_PROVISION_TOKEN', 'provision-token');
    mocks.requireAdminSession.mockResolvedValue(null);
    mocks.prisma.school.findMany.mockResolvedValueOnce([
      { id: 's-just', code: 'just', name: '江苏科技大学', prefix: 'just', isInternal: true },
    ]);
    mocks.prisma.school.create.mockResolvedValueOnce({
      id: 's-hd',
      code: 'hd',
      name: '海大合作学院',
      prefix: 'hd',
      authTrack: 'LOCAL_CREDENTIALS',
      isInternal: false,
      isActive: true,
      _count: { users: 0, classes: 0 },
    });

    const response = await createSchool(new NextRequest('http://localhost/api/admin/schools', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer provision-token',
        'x-proxy-actor': 'tenant-ops',
      },
      body: JSON.stringify({
        code: 'hd',
        name: '海大合作学院',
        prefix: 'HD',
        authTrack: 'LOCAL_CREDENTIALS',
      }),
    }));

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.school.prefix).toBe('hd');
    expect(mocks.prisma.school.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        prefix: 'hd',
        authTrack: 'LOCAL_CREDENTIALS',
        createdById: 'proxy:tenant-ops',
      }),
    }));
  });

  it('rejects prefixes containing underscore (400) and mutual prefix ambiguity (409)', async () => {
    const underscoreRes = await createSchool(new NextRequest('http://localhost/api/admin/schools', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'hd', name: '海大', prefix: 'hd_edu' }),
    }));
    expect(underscoreRes.status).toBe(400);

    mocks.prisma.school.findMany.mockResolvedValueOnce([
      { id: 's-ab', code: 'ab', name: 'School AB', prefix: 'ab', isInternal: false },
    ]);
    const conflictRes = await createSchool(new NextRequest('http://localhost/api/admin/schools', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'abc', name: 'School ABC', prefix: 'abc' }),
    }));
    expect(conflictRes.status).toBe(409);
    const conflictPayload = await conflictRes.json();
    expect(conflictPayload.code).toBe('PREFIX_AMBIGUITY_CONFLICT');
  });

  it('locks school prefix update once users or classes exist (409)', async () => {
    mocks.prisma.school.findUnique.mockResolvedValueOnce({
      id: 's-hd',
      code: 'hd',
      name: '海大',
      prefix: 'hd',
      authTrack: 'LOCAL_CREDENTIALS',
      isInternal: false,
      isActive: true,
      _count: { users: 2, classes: 1 },
    });

    const response = await updateSchool(
      new NextRequest('http://localhost/api/admin/schools/s-hd', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prefix: 'hd2' }),
      }),
      { params: Promise.resolve({ schoolId: 's-hd' }) },
    );

    expect(response.status).toBe(409);
    expect((await response.json()).code).toBe('PREFIX_LOCKED_BY_USAGE');
  });

  it('creates external students with identical studentNumber in two schools with distinct non-underscored loginNames', async () => {
    mocks.prisma.school.findFirst
      .mockResolvedValueOnce({
        id: 's-hd',
        code: 'hd',
        name: '海大',
        prefix: 'hd',
        authTrack: 'LOCAL_CREDENTIALS',
        isInternal: false,
        isActive: true,
      })
      .mockResolvedValueOnce({
        id: 's-zk',
        code: 'zk',
        name: '中科',
        prefix: 'zk',
        authTrack: 'LOCAL_CREDENTIALS',
        isInternal: false,
        isActive: true,
      });

    mocks.prisma.user.create
      .mockResolvedValueOnce({
        id: 'u-hd-1',
        name: '学生甲',
        email: null,
        employeeNumber: null,
        loginName: 'hd20240001',
        authTrack: 'LOCAL_CREDENTIALS',
        isActive: true,
        mustChangePassword: false,
        schoolId: 's-hd',
        school: { id: 's-hd', code: 'hd', name: '海大', prefix: 'hd', authTrack: 'LOCAL_CREDENTIALS' },
        role: 'STUDENT',
        accountSource: 'PLATFORM',
        createdAt: new Date(),
        profile: { studentNumber: '20240001', className: null },
      })
      .mockResolvedValueOnce({
        id: 'u-zk-1',
        name: '学生乙',
        email: null,
        employeeNumber: null,
        loginName: 'zk20240001',
        authTrack: 'LOCAL_CREDENTIALS',
        isActive: true,
        mustChangePassword: false,
        schoolId: 's-zk',
        school: { id: 's-zk', code: 'zk', name: '中科', prefix: 'zk', authTrack: 'LOCAL_CREDENTIALS' },
        role: 'STUDENT',
        accountSource: 'PLATFORM',
        createdAt: new Date(),
        profile: { studentNumber: '20240001', className: null },
      });

    const resA = await createUser(new NextRequest('http://localhost/api/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        schoolId: 's-hd',
        name: '学生甲',
        role: 'STUDENT',
        studentNumber: '20240001',
        password: 'Password123',
      }),
    }));
    const resB = await createUser(new NextRequest('http://localhost/api/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        schoolId: 's-zk',
        name: '学生乙',
        role: 'STUDENT',
        studentNumber: '20240001',
        password: 'Password456',
      }),
    }));

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect((await resA.json()).user.loginName).toBe('hd20240001');
    expect((await resB.json()).user.loginName).toBe('zk20240001');
  });

  it('keeps CENTRAL_OIDC protected (410) on create/suspend/password while allowing LOCAL_CREDENTIALS PATCH', async () => {
    mocks.prisma.school.findFirst.mockResolvedValueOnce({
      id: 's-just',
      code: 'just',
      name: '江苏科技大学',
      prefix: 'just',
      authTrack: 'CENTRAL_OIDC',
      isInternal: true,
      isActive: true,
    });

    const centralCreate = await createUser(new NextRequest('http://localhost/api/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        schoolId: 's-just',
        name: '校内生',
        role: 'STUDENT',
        studentNumber: '20240001',
      }),
    }));
    expect(centralCreate.status).toBe(410);

    const deleteRes = await deleteUser();
    expect(deleteRes.status).toBe(410);

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-central',
      authTrack: 'CENTRAL_OIDC',
      accounts: [{ id: 'acc-1' }],
    });
    const centralPatch = await patchUser(
      new NextRequest('http://localhost/api/admin/users/u-central', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      }),
      { params: Promise.resolve({ id: 'u-central' }) },
    );
    expect(centralPatch.status).toBe(410);

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-central',
      authTrack: 'CENTRAL_OIDC',
      accounts: [{ id: 'acc-1' }],
    });
    const centralPw = await patchUserPassword(
      new NextRequest('http://localhost/api/admin/users/u-central/password', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: 'newpassword' }),
      }),
      { params: Promise.resolve({ id: 'u-central' }) },
    );
    expect(centralPw.status).toBe(410);

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-local',
      authTrack: 'LOCAL_CREDENTIALS',
      accounts: [],
    });
    mocks.prisma.user.update.mockResolvedValueOnce({
      id: 'u-local',
      name: '外校生',
      email: null,
      loginName: 'hd20240001',
      authTrack: 'LOCAL_CREDENTIALS',
      isActive: false,
      role: 'STUDENT',
    });
    const localPatch = await patchUser(
      new NextRequest('http://localhost/api/admin/users/u-local', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      }),
      { params: Promise.resolve({ id: 'u-local' }) },
    );
    expect(localPatch.status).toBe(200);
    expect((await localPatch.json()).user.isActive).toBe(false);

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-local',
      authTrack: 'LOCAL_CREDENTIALS',
      accounts: [],
    });
    mocks.prisma.user.update.mockResolvedValueOnce({ id: 'u-local' });
    const localPw = await patchUserPassword(
      new NextRequest('http://localhost/api/admin/users/u-local/password', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: 'NewSecret123' }),
      }),
      { params: Promise.resolve({ id: 'u-local' }) },
    );
    expect(localPw.status).toBe(200);
    expect(mocks.hash).toHaveBeenCalledWith('NewSecret123', 10);
  });
});
