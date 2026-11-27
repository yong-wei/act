import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getServerSessionMock, prismaMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  prismaMock: {
    learningNote: {
      findMany: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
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
import { DELETE, PATCH } from '../[id]/route';

describe('/api/learning-notes routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests cleanly with 401', async () => {
    getServerSessionMock.mockResolvedValueOnce(null);
    const res = await GET(new NextRequest('http://localhost/api/learning-notes?lessonId=1-3'));
    expect(res.status).toBe(401);
  });

  it('creates a unified note carrying classroom stepId and handout sectionAnchor', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { id: 'stu-1' } });
    prismaMock.learningNote.create.mockResolvedValueOnce({
      id: 'note-1',
      userId: 'stu-1',
      lessonId: '1-3',
      sectionAnchor: 'h3-section',
      stepId: 'step-06',
      sourceSurface: 'handout_reader',
      tags: ['重点'],
      content: '比例增益拧紧了虚拟弹簧',
    });

    const req = new NextRequest('http://localhost/api/learning-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: '1-3',
        sectionAnchor: 'h3-section',
        stepId: 'step-06',
        sourceSurface: 'handout_reader',
        tags: ['重点'],
        content: '比例增益拧紧了虚拟弹簧',
        widgetSnapshotJson: { widgetId: 'ship-rl-lab', K: 8 },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.note.id).toBe('note-1');
    expect(prismaMock.learningNote.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'stu-1',
          lessonId: '1-3',
          sectionAnchor: 'h3-section',
          stepId: 'step-06',
        }),
      }),
    );
  });

  it('enforces note ownership on PATCH and DELETE', async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: 'stu-1' } });
    prismaMock.learningNote.findUnique.mockResolvedValue({
      id: 'note-other',
      userId: 'stu-2',
    });

    const patchRes = await PATCH(
      new NextRequest('http://localhost/api/learning-notes/note-other', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'tamper' }),
      }),
      { params: Promise.resolve({ id: 'note-other' }) },
    );
    expect(patchRes.status).toBe(403);

    const delRes = await DELETE(
      new NextRequest('http://localhost/api/learning-notes/note-other', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'note-other' }) },
    );
    expect(delRes.status).toBe(403);
  });
});
