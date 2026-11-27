import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { z } from 'zod';

import { authOptions } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const updateNoteSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, '笔记内容不能为空')
    .max(8000, '单条笔记请控制在 8000 字以内')
    .optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
  sectionAnchor: z.string().trim().min(1).max(128).optional().nullable(),
  stepId: z.string().trim().min(1).max(64).optional().nullable(),
  widgetSnapshotJson: z.record(z.string(), z.unknown()).optional().nullable(),
});

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await props.params;
    const existing = await prisma.learningNote.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '笔记不存在' }, { status: 404 });
    }
    if (existing.userId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const json = await request.json().catch(() => null);
    const parsed = updateNoteSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? '更新参数无效' },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const note = await prisma.learningNote.update({
      where: { id },
      data: {
        ...(data.content !== undefined ? { content: data.content } : {}),
        ...(data.tags !== undefined ? { tags: data.tags } : {}),
        ...(data.sectionAnchor !== undefined ? { sectionAnchor: data.sectionAnchor } : {}),
        ...(data.stepId !== undefined ? { stepId: data.stepId } : {}),
        ...(data.widgetSnapshotJson !== undefined
          ? {
              widgetSnapshotJson: data.widgetSnapshotJson
                ? (data.widgetSnapshotJson as Prisma.InputJsonValue)
                : Prisma.DbNull,
            }
          : {}),
      },
    });

    return NextResponse.json({ note });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Learning Note PATCH] Error:', error);
    return NextResponse.json({ error: '更新学习笔记失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await props.params;
    const existing = await prisma.learningNote.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '笔记不存在' }, { status: 404 });
    }
    if (existing.userId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.learningNote.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Learning Note DELETE] Error:', error);
    return NextResponse.json({ error: '删除学习笔记失败' }, { status: 500 });
  }
}
