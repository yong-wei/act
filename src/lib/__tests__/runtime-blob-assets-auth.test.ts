import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  readActiveRuntimeReleaseManifest: vi.fn(),
  readLatestTeacherSync: vi.fn(),
  loadSessionBoundManifest: vi.fn(),
  publicTeachingMediaUrlForDigest: vi.fn(),
  asyncSignatureUrl: vi.fn(),
  createEcsRamRoleOssClient: vi.fn(),
  prisma: {
    user: { findUnique: vi.fn() },
    classSession: { findUnique: vi.fn() },
    courseBundleRevision: { findFirst: vi.fn() },
  },
}));

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/runtime-active-release', () => ({
  readActiveRuntimeReleaseManifest: mocks.readActiveRuntimeReleaseManifest,
}));
vi.mock('@/features/classroom/session/adapters/prisma-state-runtime', () => ({
  readLatestTeacherSync: mocks.readLatestTeacherSync,
}));
vi.mock('@/lib/session-bound-manifest', () => ({
  loadSessionBoundManifest: mocks.loadSessionBoundManifest,
}));
vi.mock('@/lib/public-teaching-media', () => ({
  publicTeachingMediaUrlForDigest: mocks.publicTeachingMediaUrlForDigest,
}));
vi.mock('@/lib/runtime-release-store', () => ({
  createEcsRamRoleOssClient: mocks.createEcsRamRoleOssClient,
}));

import { GET } from '@/app/api/course-runtime/blob-assets/[sha256]/route';

const originalEnvironment = { ...process.env };

const MANIFEST_SHA = '1'.repeat(64);
const HANDOUT_JSON_SHA = '2'.repeat(64);
const HANDOUT_PDF_SHA = '3'.repeat(64);
const MEDIA_INDEX_SHA = '4'.repeat(64);

describe('blob-assets route real artifact classification and role isolation (Astra P1-04-A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnvironment, ACT_RUNTIME_OSS_RAM_ROLE: 'act-runtime-ecs-role' };
    mocks.publicTeachingMediaUrlForDigest.mockResolvedValue(null);
    mocks.asyncSignatureUrl.mockResolvedValue('https://act-course-assets.oss-cn-hangzhou.aliyuncs.com/signed-blob');
    mocks.createEcsRamRoleOssClient.mockReturnValue({ asyncSignatureUrl: mocks.asyncSignatureUrl });

    mocks.readActiveRuntimeReleaseManifest.mockResolvedValue({
      files: [
        { path: 'lessons/1-1/interactive-handout.json', sha256: HANDOUT_JSON_SHA },
        { path: 'lessons/1-1/1-1-handout.pdf', sha256: HANDOUT_PDF_SHA },
        { path: 'lessons/1-1/media/1-1-media.md', sha256: MEDIA_INDEX_SHA },
      ],
    });
    mocks.prisma.courseBundleRevision.findFirst.mockImplementation(
      async (args: { where?: { OR?: Array<Record<string, { path?: string[]; equals?: string }>> } }) => {
        const equalsVals = (args?.where?.OR ?? []).map((item) => {
          const rh = item.resourceHashes;
          return rh?.equals;
        });
        if (equalsVals.includes(MANIFEST_SHA)) {
          return {
            canonicalLessonId: '1-1',
            resourceHashes: {
              interactiveManifest: MANIFEST_SHA,
              handoutPdf: HANDOUT_PDF_SHA,
              mediaIndex: MEDIA_INDEX_SHA,
            },
          };
        }
        return null;
      },
    );

    mocks.prisma.classSession.findUnique.mockResolvedValue({
      id: 'sess-finished',
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'FINISHED',
      currentItemId: 'step-13',
    });
    mocks.readLatestTeacherSync.mockResolvedValue({
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      data: { activeStepId: 'step-13', releasedStepIds: [], revealedStepIds: [] },
    });
    mocks.loadSessionBoundManifest.mockResolvedValue({
      manifestHashMismatch: false,
      strictBindingFailed: false,
      manifestHash: MANIFEST_SHA,
      boundManifestHash: MANIFEST_SHA,
      manifest: {
        contractVersion: 2,
        lessonId: '1-1',
        courseTitle: '1-1',
        courseRouteSegment: 'unit-1-1-see-the-full-picture',
        previewMode: {},
        mediaPolicy: {},
        telemetryStrategy: '',
        teacherInsightStrategy: '',
        requiredStepFields: [],
        stepOrder: ['step-01'],
        steps: [
          {
            id: 'step-01',
            title: '导入',
            bopppsStage: 'Bridge',
            stageLayout: 'split-visual-explain',
            beats: [{ id: 'b1', role: 'intro', durationSec: 30, headline: '导入', stageFocus: 'visual', visualCue: 'x' }],
            interactionSpec: { mode: 'passive', activityCards: [] },
            modules: [],
          },
        ],
      },
    });
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it('denies STUDENT in FINISHED session from raw interactiveManifest / interactive-handout.json / media index blobs while allowing handoutPdf', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      role: 'STUDENT',
      profile: { classId: 'class-1' },
    });

    const manifestRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${MANIFEST_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: MANIFEST_SHA }) },
    );
    expect(manifestRes.status).toBe(403);

    const handoutJsonRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${HANDOUT_JSON_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: HANDOUT_JSON_SHA }) },
    );
    expect(handoutJsonRes.status).toBe(403);

    const mediaIndexRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${MEDIA_INDEX_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: MEDIA_INDEX_SHA }) },
    );
    expect(mediaIndexRes.status).toBe(403);

    const pdfRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${HANDOUT_PDF_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: HANDOUT_PDF_SHA }) },
    );
    expect(pdfRes.status).toBe(307);
  });

  it('allows TEACHER to download raw interactiveManifest and interactive-handout.json blobs', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER', profile: null },
    });

    const manifestRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${MANIFEST_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: MANIFEST_SHA }) },
    );
    expect(manifestRes.status).toBe(307);

    const handoutJsonRes = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${HANDOUT_JSON_SHA}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: HANDOUT_JSON_SHA }) },
    );
    expect(handoutJsonRes.status).toBe(307);
  });

  it('rejects STUDENT and anonymous requests for historical retired-release blobs no longer in active manifest or CourseBundleRevision (Astra P1-04-A)', async () => {
    const retiredHandoutJsonSha = '5'.repeat(64);
    const retiredReviewSha = '6'.repeat(64);

    mocks.getServerSession.mockResolvedValueOnce({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    const studentHandoutJson = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${retiredHandoutJsonSha}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: retiredHandoutJsonSha }) },
    );
    expect(studentHandoutJson.status).toBe(403);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();

    mocks.getServerSession.mockResolvedValueOnce(null);
    const anonReview = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${retiredReviewSha}`),
      { params: Promise.resolve({ sha256: retiredReviewSha }) },
    );
    expect(anonReview.status).toBe(403);
    expect(mocks.createEcsRamRoleOssClient).not.toHaveBeenCalled();

    mocks.getServerSession.mockResolvedValueOnce({
      user: { id: 'teacher-1', role: 'TEACHER', profile: null },
    });
    const teacherRetired = await GET(
      new Request(`https://act.example/api/course-runtime/blob-assets/${retiredHandoutJsonSha}?sessionId=sess-finished`),
      { params: Promise.resolve({ sha256: retiredHandoutJsonSha }) },
    );
    expect(teacherRetired.status).toBe(307);
  });
});
