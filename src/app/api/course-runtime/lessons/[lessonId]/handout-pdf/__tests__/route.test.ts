import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  resolveServerHandoutAccess: vi.fn(),
  createInternalHandoutPrintToken: vi.fn(() => 'internal-token-123'),
  loadLessonRuntimeEntry: vi.fn(),
  loadSessionBoundLessonRuntime: vi.fn(),
  readBoundResourceBytes: vi.fn(),
  sessionBundleBindingFromRevision: vi.fn(),
  generateLessonHandoutPdf: vi.fn(),
  readFile: vi.fn(),
}));

vi.mock('node:fs/promises', () => ({
  readFile: mocks.readFile,
}));
vi.mock('@/lib/interactive-handout/handout-page-security', () => ({
  resolveServerHandoutAccess: mocks.resolveServerHandoutAccess,
  createInternalHandoutPrintToken: mocks.createInternalHandoutPrintToken,
}));
vi.mock('@/lib/course-bundle', () => ({
  loadLessonRuntimeEntry: mocks.loadLessonRuntimeEntry,
  loadSessionBoundLessonRuntime: mocks.loadSessionBoundLessonRuntime,
  readBoundResourceBytes: mocks.readBoundResourceBytes,
  sessionBundleBindingFromRevision: mocks.sessionBundleBindingFromRevision,
}));
vi.mock('@/lib/handout-pdf-export', () => ({
  generateLessonHandoutPdf: mocks.generateLessonHandoutPdf,
}));
vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/nextjs-dynamic-error', () => ({
  rethrowIfNextDynamicError: vi.fn(),
}));

import { GET } from '../route';

describe('GET /api/course-runtime/lessons/[lessonId]/handout-pdf authorization gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadLessonRuntimeEntry.mockResolvedValue({
      lesson: { id: '1-1', title: '自动控制的基本概念与调节机制' },
    });
    mocks.loadSessionBoundLessonRuntime.mockResolvedValue({
      status: 'legacy',
      lessonRuntime: {
        lesson: { id: '1-1', title: '自动控制的基本概念与调节机制' },
      },
    });
    mocks.sessionBundleBindingFromRevision.mockImplementation((rev: { resourceHashes?: Record<string, unknown> }) => ({
      resourceHashes: rev.resourceHashes ?? {},
    }));
    mocks.readFile.mockResolvedValue(Buffer.from('%PDF-1.4\n'));
  });

  it('returns 403 for anonymous visitors and unrevealed/partial ACTIVE student sessions without reading PDF', async () => {
    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: false,
      hasExplicitSession: false,
      exercisesUnlocked: false,
    });
    const anonRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(anonRes.status).toBe(403);
    expect(mocks.readFile).not.toHaveBeenCalled();

    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: false,
      sessionId: 'sess-active-partial',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: false,
    });
    const partialRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-active-partial'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(partialRes.status).toBe(403);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });

  it('serves the PDF with no-store cache headers when session is unlocked/FINISHED or caller is teacher', async () => {
    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({
      allowed: true,
      sessionId: 'sess-finished',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: true,
    });
    const okRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-finished'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('Content-Type')).toBe('application/pdf');
    expect(okRes.headers.get('Cache-Control')).toBe('no-store');
  });

  it('enforces single-use and lesson-bound verification on internal handout export tokens', async () => {
    const actualSecurity = await vi.importActual<
      typeof import('@/lib/interactive-handout/handout-page-security')
    >('@/lib/interactive-handout/handout-page-security');

    const token = actualSecurity.createInternalHandoutPrintToken('1-1');
    expect(actualSecurity.verifyInternalHandoutPrintToken('1-2', token)).toBe(false);
    expect(actualSecurity.verifyInternalHandoutPrintToken('1-1', token)).toBe(true);
    // Reusing the same single-use nonce must fail closed
    expect(actualSecurity.verifyInternalHandoutPrintToken('1-1', token)).toBe(false);
  });

  it('serves captured historical handoutPdf bytes for bound sessions and fails closed on drift without reading mounted PDF (Astra P1-04-B)', async () => {
    const shaA = 'a'.repeat(64);
    mocks.resolveServerHandoutAccess.mockResolvedValue({
      allowed: true,
      actorRole: 'STUDENT',
      sessionId: 'sess-bound-a',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: true,
    });
    mocks.loadSessionBoundLessonRuntime.mockResolvedValueOnce({
      status: 'bound',
      revision: {
        id: 'rev-a',
        canonicalLessonId: '1-1',
        resourceHashes: { handoutPdf: shaA },
      },
      lessonRuntime: {
        lesson: {
          id: '1-1',
          lesson_id: '1-1',
          title: '自动控制的基本概念与调节机制（历史版本A）',
          handout_pdf_source_path: 'course-content/runtime/lessons/1-1/1-1-handout.pdf',
        },
      },
    });
    mocks.readBoundResourceBytes.mockResolvedValueOnce({
      bytes: Buffer.from('%PDF-version-A'),
      source: 'captured-blob',
    });

    const boundRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-bound-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(boundRes.status).toBe(200);
    expect(Buffer.from(await boundRes.arrayBuffer()).toString('utf8')).toBe('%PDF-version-A');
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(mocks.generateLessonHandoutPdf).not.toHaveBeenCalled();

    mocks.loadSessionBoundLessonRuntime.mockResolvedValueOnce({
      status: 'bound',
      revision: {
        id: 'rev-a',
        canonicalLessonId: '1-1',
        resourceHashes: { handoutPdf: shaA },
      },
      lessonRuntime: {
        lesson: {
          id: '1-1',
          lesson_id: '1-1',
          title: '自动控制的基本概念与调节机制（历史版本A）',
        },
      },
    });
    mocks.readBoundResourceBytes.mockResolvedValueOnce(null);

    const driftRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-bound-a'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(driftRes.status).toBe(409);
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(mocks.generateLessonHandoutPdf).not.toHaveBeenCalled();

    mocks.loadSessionBoundLessonRuntime.mockResolvedValueOnce({
      status: 'bound',
      revision: {
        id: 'rev-no-pdf',
        canonicalLessonId: '1-1',
        resourceHashes: {},
      },
      lessonRuntime: {
        lesson: { id: '1-1', lesson_id: '1-1', title: '无PDF版本' },
      },
    });

    const absentRes = await GET(
      new Request('http://localhost/api/course-runtime/lessons/1-1/handout-pdf?sessionId=sess-no-pdf'),
      { params: Promise.resolve({ lessonId: '1-1' }) },
    );
    expect(absentRes.status).toBe(404);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });
});
