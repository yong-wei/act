import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { z } from 'zod';

import { authOptions } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ALLOWED_SOURCE_SURFACES = new Set([
  'handout_reader',
  'classroom_rail',
  'classroom_drawer',
  'textbook_reader',
]);

const createNoteSchema = z.object({
  lessonId: z.string().trim().min(1).max(64).optional().nullable(),
  sectionAnchor: z.string().trim().min(1).max(128).optional().nullable(),
  blockId: z.string().trim().min(1).max(128).optional().nullable(),
  stepId: z.string().trim().min(1).max(64).optional().nullable(),
  nodeId: z.string().trim().min(1).max(128).optional().nullable(),
  sourceSurface: z
    .string()
    .trim()
    .refine((val) => ALLOWED_SOURCE_SURFACES.has(val), 'Unsupported sourceSurface')
    .optional(),
  sessionId: z.string().trim().min(1).max(128).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
  content: z.string().trim().min(1, '笔记内容不能为空').max(8000, '单条笔记请控制在 8000 字以内'),
  quoteText: z.string().trim().max(1000).optional().nullable(),
  quoteRangeJson: z.record(z.string(), z.unknown()).optional().nullable(),
  widgetSnapshotJson: z.record(z.string(), z.unknown()).optional().nullable(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const lessonId = searchParams.get('lessonId')?.trim() || undefined;
    const sectionAnchor = searchParams.get('sectionAnchor')?.trim() || undefined;
    const stepId = searchParams.get('stepId')?.trim() || undefined;
    const nodeId = searchParams.get('nodeId')?.trim() || undefined;
    const tag = searchParams.get('tag')?.trim() || undefined;

    const where: Prisma.LearningNoteWhereInput = {
      userId: session.user.id,
      ...(lessonId ? { lessonId } : {}),
      ...(nodeId ? { nodeId } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
    };

    if (sectionAnchor && stepId) {
      where.OR = [{ sectionAnchor }, { stepId }];
    } else if (sectionAnchor) {
      where.sectionAnchor = sectionAnchor;
    } else if (stepId) {
      where.stepId = stepId;
    }

    const notes = await prisma.learningNote.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ notes });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Learning Notes GET] Error:', error);
    return NextResponse.json({ error: '读取学习笔记失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const json = await request.json().catch(() => null);
    const parsed = createNoteSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? '笔记参数格式无效' },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const note = await prisma.learningNote.create({
      data: {
        userId: session.user.id,
        lessonId: data.lessonId ?? null,
        sectionAnchor: data.sectionAnchor ?? null,
        blockId: data.blockId ?? null,
        stepId: data.stepId ?? null,
        nodeId: data.nodeId ?? null,
        sourceSurface: data.sourceSurface ?? 'handout_reader',
        sessionId: data.sessionId ?? null,
        tags: data.tags ?? [],
        content: data.content,
        quoteText: data.quoteText ?? null,
        quoteRangeJson: data.quoteRangeJson
          ? (data.quoteRangeJson as Prisma.InputJsonValue)
          : undefined,
        widgetSnapshotJson: data.widgetSnapshotJson
          ? (data.widgetSnapshotJson as Prisma.InputJsonValue)
          : undefined,
      },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Learning Notes POST] Error:', error);
    return NextResponse.json({ error: '保存学习笔记失败' }, { status: 500 });
  }
}
