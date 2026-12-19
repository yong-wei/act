import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  asyncSignatureUrl: vi.fn(),
  createEcsRamRoleOssClient: vi.fn(),
  publicTeachingMediaUrlForDigest: vi.fn(),
  findProtectedRuntimeArtifactByDigest: vi.fn(),
  resolveServerHandoutAccess: vi.fn(),
}));

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/public-teaching-media', () => ({ publicTeachingMediaUrlForDigest: mocks.publicTeachingMediaUrlForDigest }));

vi.mock('@/lib/runtime-release-store', () => ({
  createEcsRamRoleOssClient: mocks.createEcsRamRoleOssClient,
}));

vi.mock('@/lib/interactive-handout/handout-page-security', () => ({
  findProtectedRuntimeArtifactByDigest: mocks.findProtectedRuntimeArtifactByDigest,
  resolveServerHandoutAccess: mocks.resolveServerHandoutAccess,
}));

import { GET } from '@/app/api/course-runtime/blob-assets/[sha256]/route';

const originalEnvironment = { ...process.env };

function invoke(sha256: string) {
  return GET(
    new Request(`https://act.example/api/course-runtime/blob-assets/${sha256}`),
    { params: Promise.resolve({ sha256 }) },
  );
}

describe('runtime blob assets route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({ user: { id: 'teacher-1', role: 'TEACHER' } });
    mocks.publicTeachingMediaUrlForDigest.mockResolvedValue(null);
    mocks.findProtectedRuntimeArtifactByDigest.mockResolvedValue(null);
    mocks.resolveServerHandoutAccess.mockResolvedValue({ allowed: false, hasExplicitSession: false });
    mocks.createEcsRamRoleOssClient.mockReturnValue({ asyncSignatureUrl: mocks.asyncSignatureUrl });
    process.env = { ...originalEnvironment, ACT_RUNTIME_OSS_RAM_ROLE: 'act-runtime-ecs-role' };
    mocks.createEcsRamRoleOssClient.mockReturnValue({ asyncSignatureUrl: mocks.asyncSignatureUrl });
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it('signs the content-addressed blob for a captured sha256', async () => {
    mocks.asyncSignatureUrl.mockResolvedValue('https://act-course-assets.oss-cn-hangzhou.aliyuncs.com/signed?Expires=777');
    const sha = 'a'.repeat(64);

    const response = await invoke(sha);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toContain('Expires=777');
    expect(mocks.asyncSignatureUrl).toHaveBeenCalledWith(
      `runtime/blobs/sha256/${sha}`,
      { expires: 300, method: 'GET' },
    );
  });

  it('rejects non-sha256 identifiers without touching OSS', async () => {
    const response = await invoke('not-a-sha');
    expect(response.status).toBe(404);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();
    expect(mocks.publicTeachingMediaUrlForDigest).not.toHaveBeenCalled();
  });

  it('serves an exactly qualified public digest without requiring ECS signing credentials', async () => {
    delete process.env.ACT_RUNTIME_OSS_RAM_ROLE;
    const digest = 'c'.repeat(64);
    const url = `https://static.adapt-learn.online/teaching-media/sha256/${digest}/asset.pdf`;
    mocks.publicTeachingMediaUrlForDigest.mockResolvedValue(url);
    const response = await invoke(digest);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(url);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();
  });

  it('does not emit a public OSS URL when the workstation has no RAM role', async () => {
    delete process.env.ACT_RUNTIME_OSS_RAM_ROLE;
    const response = await invoke('b'.repeat(64));
    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();
  });

  it('rejects unrevealed/anonymous blob downloads of captured handout PDF digests with 403 and allows when unlocked (Astra P1-04)', async () => {
    const protectedSha = 'd'.repeat(64);
    mocks.findProtectedRuntimeArtifactByDigest.mockResolvedValue({ lessonId: '1-1', kind: 'handout-pdf' });
    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: false,
      actorRole: 'STUDENT',
      hasExplicitSession: false,
      exercisesUnlocked: false,
    });

    const forbiddenRes = await invoke(protectedSha);
    expect(forbiddenRes.status).toBe(403);
    expect(mocks.publicTeachingMediaUrlForDigest).not.toHaveBeenCalled();
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();

    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: true,
      actorRole: 'STUDENT',
      hasExplicitSession: true,
      exercisesUnlocked: true,
    });
    mocks.asyncSignatureUrl.mockResolvedValue('https://act-course-assets.oss-cn-hangzhou.aliyuncs.com/signed-handout');
    const allowedRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${protectedSha}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: protectedSha }) },
    );
    expect(allowedRes.status).toBe(307);
    expect(allowedRes.headers.get('location')).toContain('signed-handout');
  });

  it('rejects students from raw interactive-manifest and interactive-handout blobs even after session handout unlock (Astra P1-04-A)', async () => {
    const manifestSha = 'e'.repeat(64);
    mocks.findProtectedRuntimeArtifactByDigest.mockResolvedValue({
      lessonId: '1-1',
      kind: 'interactive-manifest',
    });
    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: true,
      actorRole: 'STUDENT',
      hasExplicitSession: true,
      exercisesUnlocked: true,
    });

    const studentRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${manifestSha}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: manifestSha }) },
    );
    expect(studentRes.status).toBe(403);
    expect(mocks.publicTeachingMediaUrlForDigest).not.toHaveBeenCalled();
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();

    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: true,
      actorRole: 'TEACHER',
      hasExplicitSession: true,
      exercisesUnlocked: true,
    });
    mocks.asyncSignatureUrl.mockResolvedValue('https://act-course-assets.oss-cn-hangzhou.aliyuncs.com/signed-manifest');
    const teacherRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${manifestSha}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: manifestSha }) },
    );
    expect(teacherRes.status).toBe(307);
    expect(teacherRes.headers.get('location')).toContain('signed-manifest');
  });

  it('rejects anonymous and STUDENT requests for unclassified private OSS blobs with 403', async () => {
    const unknownPrivateSha = 'f'.repeat(64);
    mocks.findProtectedRuntimeArtifactByDigest.mockResolvedValue(null);
    mocks.publicTeachingMediaUrlForDigest.mockResolvedValue(null);

    mocks.getServerSession.mockResolvedValueOnce(null);
    const anonRes = await invoke(unknownPrivateSha);
    expect(anonRes.status).toBe(403);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();

    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'student-1', role: 'STUDENT' } });
    const studentRes = await invoke(unknownPrivateSha);
    expect(studentRes.status).toBe(403);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();
  });
});
