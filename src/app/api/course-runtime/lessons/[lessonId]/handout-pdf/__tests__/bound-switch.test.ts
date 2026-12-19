import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const manifestAJson = JSON.stringify({
  contract_version: 2,
  lesson_id: '1-1',
  course_title: '1-1（历史版本A）',
  steps: {
    'step-01': {
      id: 'step-01',
      title: '历史版本A步骤',
      bopppsStage: 'Bridge',
      stageLayout: 'split-visual-explain',
      beats: [{ id: 'b1', role: 'intro', durationSec: 30, headline: '导入', stageFocus: 'visual', visualCue: 'x' }],
      interactionSpec: { mode: 'passive', activityCards: [] },
      modules: [],
    },
  },
});
const MANIFEST_A_SHA = createHash('sha256').update(manifestAJson).digest('hex');
const MANIFEST_B_SHA = 'b'.repeat(64);
const PDF_A_SHA = 'c'.repeat(64);

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  readLatestTeacherSync: vi.fn(),
  loadRuntimeLessonManifestSnapshot: vi.fn(),
  readRuntimeBlobBySha256: vi.fn(),
  loadSessionBoundLessonRuntime: vi.fn(),
  readBoundResourceBytes: vi.fn(),
  prisma: {
    user: { findUnique: vi.fn() },
    classSession: { findUnique: vi.fn() },
  },
}));

vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }));
vi.mock('@/features/classroom/session/adapters/prisma-state-runtime', () => ({
  readLatestTeacherSync: mocks.readLatestTeacherSync,
}));
vi.mock('@/lib/session-lesson-snapshot', () => ({
  loadRuntimeLessonManifestSnapshot: mocks.loadRuntimeLessonManifestSnapshot,
  resolveRuntimeLessonKeyFromRouteSegment: vi.fn(() => '1-1'),
}));
vi.mock('@/lib/course-bundle', () => ({
  loadLessonRuntimeEntry: vi.fn(),
  loadSessionBoundLessonRuntime: mocks.loadSessionBoundLessonRuntime,
  readBoundResourceBytes: mocks.readBoundResourceBytes,
  sessionBundleBindingFromRevision: (rev: { resourceHashes?: Record<string, unknown> }) => ({
    resourceHashes: rev.resourceHashes ?? {},
  }),
  readRuntimeBlobBySha256: mocks.readRuntimeBlobBySha256,
}));

import { GET } from '../route';

describe('GET /api/course-runtime/lessons/[lessonId]/handout-pdf across full runtime switch (Astra P1-04-B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      role: 'STUDENT',
      profile: { classId: 'class-1' },
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({
      id: 'sess-a',
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'FINISHED',
      currentItemId: 'step-01',
      manifestHash: MANIFEST_A_SHA,
      courseBundleRevision: {
        canonicalLessonId: '1-1',
        manifestHash: MANIFEST_A_SHA,
      },
      plan: {
        title: '1-1 互动课堂',
        items: [],
      },
    });
    mocks.readLatestTeacherSync.mockResolvedValue({
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      data: { activeStepId: 'step-01', releasedStepIds: [], revealedStepIds: [] },
    });
    // Mounted runtime already switched to version B!
    mocks.loadRuntimeLessonManifestSnapshot.mockReturnValue({
      manifest: {
        contract_version: 2,
        lesson_id: '1-1',
        course_title: '1-1（新版B）',
        steps: {},
      },
      snapshot: {
        manifestHash: MANIFEST_B_SHA,
      },
    });
    // Captured manifest A is still available in content-addressed blob storage
    mocks.readRuntimeBlobBySha256.mockImplementation(async (sha: string) => (
      sha === MANIFEST_A_SHA ? Buffer.from(manifestAJson, 'utf8') : null
    ));
    mocks.loadSessionBoundLessonRuntime.mockResolvedValue({
      status: 'bound',
      revision: {
        id: 'rev-a',
        canonicalLessonId: '1-1',
        manifestHash: MANIFEST_A_SHA,
        resourceHashes: { handoutPdf: PDF_A_SHA },
      },
      lessonRuntime: {
        lesson: {
          id: '1-1',
          lesson_id: '1-1',
          title: '1-1（历史版本A）',
          handout_pdf_source_path: 'course-content/runtime/lessons/1-1/1-1-handout.pdf',
        },
      },
    });
    mocks.readBoundResourceBytes.mockResolvedValue({
      bytes: Buffer.from('%PDF-bound-version-A'),
      source: 'captured-blob',
    });
  });

  it('authorizes FINISHED student via captured manifest A blob and returns historical PDF A even after active runtime switched to B', async () => {
    const res = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).toString('utf8')).toBe('%PDF-bound-version-A');
    expect(mocks.readRuntimeBlobBySha256).toHaveBeenCalledWith(MANIFEST_A_SHA);
  });

  it('rejects unrevealed ACTIVE student and cross-class student with 403 even when captured manifest A blob exists', async () => {
    mocks.prisma.classSession.findUnique.mockResolvedValueOnce({
      id: 'sess-a',
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'ACTIVE',
      currentItemId: 'step-01',
      manifestHash: MANIFEST_A_SHA,
      courseBundleRevision: { canonicalLessonId: '1-1', manifestHash: MANIFEST_A_SHA },
      plan: { title: '1-1 互动课堂', items: [] },
    });
    mocks.prisma.classSession.findUnique.mockResolvedValueOnce({
      id: 'sess-a',
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'ACTIVE',
      currentItemId: 'step-01',
      manifestHash: MANIFEST_A_SHA,
      courseBundleRevision: { canonicalLessonId: '1-1', manifestHash: MANIFEST_A_SHA },
      plan: { title: '1-1 互动课堂', items: [] },
    });

    const activeRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(activeRes.status).toBe(403);

    mocks.prisma.user.findUnique.mockResolvedValueOnce({
      role: 'STUDENT',
      profile: { classId: 'other-class' },
    });
    const wrongClassRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(wrongClassRes.status).toBe(403);
  });

  it('fails closed with 403 when captured manifest A blob is missing after full runtime switch', async () => {
    mocks.readRuntimeBlobBySha256.mockResolvedValueOnce(null);
    const res = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(res.status).toBe(403);
  });
});
