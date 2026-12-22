import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  classSessionFindUnique: vi.fn(),
  classSessionFindMany: vi.fn(),
  userFindUnique: vi.fn(),
  loadSessionBoundManifest: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    classSession: {
      findUnique: mocks.classSessionFindUnique,
      findMany: mocks.classSessionFindMany,
    },
    courseBundleRevision: { findFirst: vi.fn() },
  },
}));
vi.mock('@/lib/session-bound-manifest', () => ({
  loadSessionBoundManifest: mocks.loadSessionBoundManifest,
}));
vi.mock('@/features/classroom/session/adapters/prisma-state-runtime', () => ({
  readLatestTeacherSync: vi.fn(async () => null),
}));

import { resolveServerHandoutAccess } from '@/lib/interactive-handout/handout-page-security';

const EXT_LESSONS = ['ext-2-1', 'ext-2-4', 'ext-3-6', 'ext-4-6', 'ext-5-3', 'ext-6-1'];

describe('resolveServerHandoutAccess (Codex Round 1 P2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue(null);
    mocks.userFindUnique.mockResolvedValue({ role: 'STUDENT', profile: { classId: 'class-1' } });
    mocks.classSessionFindMany.mockResolvedValue([]);
    mocks.classSessionFindUnique.mockResolvedValue(null);
    mocks.loadSessionBoundManifest.mockResolvedValue({
      strictBindingFailed: false,
      manifestHashMismatch: false,
      manifest: null,
    });
  });

  it('unlocks all 6 pure-online extension handouts when no sessionId is provided', async () => {
    for (const lessonId of EXT_LESSONS) {
      const result = await resolveServerHandoutAccess({ lessonId });
      expect(result).toMatchObject({
        allowed: true,
        hasExplicitSession: false,
        exercisesUnlocked: true,
      });
    }
  });

  it('keeps explicit unauthorized sessionId requests closed even for extension handouts', async () => {
    mocks.getServerSession.mockResolvedValue({ user: { id: 'stu-1', role: 'STUDENT' } });
    const result = await resolveServerHandoutAccess({
      lessonId: 'ext-2-1',
      sessionId: 'sess-active-other',
    });
    expect(result).toMatchObject({
      allowed: false,
      hasExplicitSession: true,
      exercisesUnlocked: false,
    });
  });

  it('keeps mainline lessons locked for anonymous direct access without a finished session', async () => {
    for (const lessonId of ['2-2', '3-2']) {
      const result = await resolveServerHandoutAccess({ lessonId });
      expect(result).toMatchObject({
        allowed: false,
        hasExplicitSession: false,
        exercisesUnlocked: false,
      });
    }
  });
});
