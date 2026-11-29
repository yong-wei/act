import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getServerSessionMock, prismaMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  prismaMock: {
    handoutReadingProgress: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    knowledgeNode: {
      findUnique: vi.fn(),
    },
    knowledgeProgress: {
      upsert: vi.fn(),
    },
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

import { GET, POST } from '../route';

describe('/api/handout-progress routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merges read anchors idempotently and syncs valid KnowledgeProgress', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { id: 'stu-1' } });
    prismaMock.handoutReadingProgress.findUnique.mockResolvedValueOnce({
      id: 'prog-1',
      userId: 'stu-1',
      lessonId: '1-3',
      readSectionAnchors: ['h1-intro'],
      completedBlockIds: [],
      scrollPercent: 20,
      completionPercent: 20,
    });
    prismaMock.handoutReadingProgress.upsert.mockResolvedValueOnce({
      id: 'prog-1',
      lessonId: '1-3',
      readSectionAnchors: ['h1-intro', 'h2-gain', 'h3-spring'],
      completionPercent: 60,
    });
    prismaMock.knowledgeNode.findUnique.mockResolvedValueOnce({ id: 'node-rl-1' });
    prismaMock.knowledgeProgress.upsert.mockResolvedValueOnce({ id: 'kp-1' });

    const req = new NextRequest('http://localhost/api/handout-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: '1-3',
        lastSectionAnchor: 'h3-spring',
        readSectionAnchors: ['h2-gain', 'h3-spring'],
        totalSections: 5,
        scrollPercent: 58,
        activeReadSecondsDelta: 15,
        lastNodeId: 'node-rl-1',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.progress.readSectionAnchors).toEqual(['h1-intro', 'h2-gain', 'h3-spring']);
    expect(prismaMock.knowledgeProgress.upsert).toHaveBeenCalledTimes(1);
  });

  it('returns book-wide summary on GET ?scope=book', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { id: 'stu-1' } });
    prismaMock.handoutReadingProgress.findMany.mockResolvedValueOnce([
      { lessonId: '1-3', completionPercent: 85, lastSectionAnchor: 'h4-skeleton' },
    ]);

    const res = await GET(new NextRequest('http://localhost/api/handout-progress?scope=book'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(body.latest.lessonId).toBe('1-3');
  });
});
