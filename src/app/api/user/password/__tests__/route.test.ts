import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthTrack } from '@prisma/client';

const mocks = vi.hoisted(() => ({
  getServerAuthSession: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('bcryptjs', () => ({
  compare: mocks.compare,
  hash: mocks.hash,
}));

import { GET, PATCH } from '../route';

function buildPatchRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/user/password', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('/api/user/password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerAuthSession.mockResolvedValue({
      user: { id: 'stu-local-1', role: 'STUDENT' },
    });
    mocks.compare.mockResolvedValue(true);
    mocks.hash.mockResolvedValue('new-hashed-pw');
    mocks.prisma.user.update.mockResolvedValue({ id: 'stu-local-1' });
  });

  it('returns 401 when unauthenticated', async () => {
    mocks.getServerAuthSession.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);

    mocks.getServerAuthSession.mockResolvedValueOnce(null);
    expect((await PATCH(buildPatchRequest({ newPassword: 'newpass123' }))).status).toBe(401);
  });

  it('reports password security state for LOCAL_CREDENTIALS and CENTRAL_OIDC users via GET', async () => {
    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'stu-local-1',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      loginName: 'hd20240001',
      passwordHash: null,
      mustChangePassword: true,
      school: { name: '海大合作学院', prefix: 'hd' },
      accounts: [],
    });

    const localRes = await GET();
    expect(localRes.status).toBe(200);
    await expect(localRes.json()).resolves.toEqual({
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      canChangePassword: true,
      hasPassword: false,
      mustChangePassword: true,
      loginName: 'hd20240001',
      schoolName: '海大合作学院',
    });

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'stu-oidc-1',
      authTrack: AuthTrack.CENTRAL_OIDC,
      loginName: 'just20240001',
      passwordHash: null,
      mustChangePassword: false,
      school: { name: '江苏科技大学', prefix: 'just' },
      accounts: [{ id: 'acc-platform-1' }],
    });

    const oidcRes = await GET();
    expect(oidcRes.status).toBe(200);
    await expect(oidcRes.json()).resolves.toEqual({
      authTrack: AuthTrack.CENTRAL_OIDC,
      canChangePassword: false,
      hasPassword: false,
      mustChangePassword: false,
      loginName: 'just20240001',
      schoolName: '江苏科技大学',
    });
  });

  it('rejects CENTRAL_OIDC user and platform-account mapped user with 410 Gone', async () => {
    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'stu-oidc-1',
      authTrack: AuthTrack.CENTRAL_OIDC,
      passwordHash: null,
      accounts: [],
    });

    const centralRes = await PATCH(
      buildPatchRequest({ currentPassword: 'oldpass', newPassword: 'newpass123' }),
    );
    expect(centralRes.status).toBe(410);
    await expect(centralRes.json()).resolves.toEqual({
      error: '校内账号请通过统一身份中心修改或重置密码',
    });

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'stu-platform-mapped',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      passwordHash: 'old-hash',
      accounts: [{ id: 'acc-1' }],
    });

    const mappedRes = await PATCH(
      buildPatchRequest({ currentPassword: 'oldpass', newPassword: 'newpass123' }),
    );
    expect(mappedRes.status).toBe(410);
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });

  it('requires valid currentPassword when passwordHash exists and clears mustChangePassword on update', async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: 'stu-local-1',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      passwordHash: 'stored-hash',
      accounts: [],
    });

    // Missing currentPassword -> 400
    const missingRes = await PATCH(buildPatchRequest({ newPassword: 'newpass123' }));
    expect(missingRes.status).toBe(400);

    // Wrong currentPassword -> 400
    mocks.compare.mockResolvedValueOnce(false);
    const wrongRes = await PATCH(
      buildPatchRequest({ currentPassword: 'wrongpass', newPassword: 'newpass123' }),
    );
    expect(wrongRes.status).toBe(400);

    // Same password -> 400
    mocks.compare.mockResolvedValueOnce(true);
    const sameRes = await PATCH(
      buildPatchRequest({ currentPassword: 'newpass123', newPassword: 'newpass123' }),
    );
    expect(sameRes.status).toBe(400);

    // Valid change -> 200 and clears mustChangePassword
    mocks.compare.mockResolvedValueOnce(true);
    const okRes = await PATCH(
      buildPatchRequest({ currentPassword: 'initPass123', newPassword: 'NewStrongPass99' }),
    );
    expect(okRes.status).toBe(200);
    await expect(okRes.json()).resolves.toEqual({ success: true });
    expect(mocks.hash).toHaveBeenCalledWith('NewStrongPass99', 10);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'stu-local-1' },
      data: {
        passwordHash: 'new-hashed-pw',
        mustChangePassword: false,
      },
    });
  });

  it('allows LOCAL_CREDENTIALS user with passwordHash === null to initialize local password without currentPassword', async () => {
    mocks.getServerAuthSession.mockResolvedValueOnce({
      user: { id: 'stu-ilab-local', role: 'STUDENT' },
    });
    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      id: 'stu-ilab-local',
      authTrack: AuthTrack.LOCAL_CREDENTIALS,
      passwordHash: null,
      accounts: [],
    });

    const res = await PATCH(buildPatchRequest({ newPassword: 'FirstLocalPass88' }));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true });
    expect(mocks.compare).not.toHaveBeenCalled();
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'stu-ilab-local' },
      data: {
        passwordHash: 'new-hashed-pw',
        mustChangePassword: false,
      },
    });
  });
});
