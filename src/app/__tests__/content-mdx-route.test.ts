import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  resolveServerHandoutAccess: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/interactive-handout/handout-page-security', () => ({
  resolveServerHandoutAccess: mocks.resolveServerHandoutAccess,
}));

describe('/api/content/mdx route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resolveServerHandoutAccess.mockResolvedValue({ allowed: false, hasExplicitSession: false });
  });
  it('serves runtime markdown through the content path boundary', async () => {
    const { GET } = await import('@/app/api/content/mdx/route');

    const response = await GET(new Request(
      'http://localhost/api/content/mdx?path=course-content/runtime/lessons/3-8/3-8-handout.md',
    ));
    const payload = await response.json() as { content?: string };

    expect(response.status).toBe(200);
    expect(payload.content).toContain('频域判别');
  });

  it('rejects traversal and project-root arbitrary reads', async () => {
    const { GET } = await import('@/app/api/content/mdx/route');

    const traversal = await GET(new Request(
      'http://localhost/api/content/mdx?path=course-content/runtime/../authoring/shared/lesson-id-map.json',
    ));
    const arbitraryRootRead = await GET(new Request('http://localhost/api/content/mdx?path=package.json'));

    expect(traversal.status).toBe(400);
    expect(arbitraryRootRead.status).toBe(400);
  });

  it('blocks unrevealed/anonymous direct MDX reads of lesson 1-1 handout and review artifacts while allowing unlocked access (Kimi P1)', async () => {
    const { GET } = await import('@/app/api/content/mdx/route');

    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({ allowed: false, hasExplicitSession: false });
    const blocked11 = await GET(new Request(
      'http://localhost/api/content/mdx?path=course-content/runtime/lessons/1-1/1-1-handout.md',
    ));
    expect(blocked11.status).toBe(403);

    const blockedReview = await GET(new Request(
      'http://localhost/api/content/mdx?path=course-content/runtime/lessons/1-1/review/review-report.md',
    ));
    expect(blockedReview.status).toBe(404);

    mocks.resolveServerHandoutAccess.mockResolvedValueOnce({ allowed: true, hasExplicitSession: true });
    const unlocked11 = await GET(new Request(
      'http://localhost/api/content/mdx?path=course-content/runtime/lessons/1-1/1-1-handout.md&sessionId=sess-finished',
    ));
    expect(unlocked11.status).toBe(200);
    const body = (await unlocked11.json()) as { content?: string };
    expect(body.content).toContain('自动控制');
  });
});
