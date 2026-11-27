import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';

import { authOptions } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const progressMutationSchema = z.object({
  lessonId: z.string().trim().min(1).max(64),
  lastSectionAnchor: z.string().trim().min(1).max(128).optional().nullable(),
  lastStepId: z.string().trim().min(1).max(64).optional().nullable(),
  readSectionAnchors: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
  completedBlockIds: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
  scrollPercent: z.number().int().min(0).max(100).optional(),
  totalSections: z.number().int().min(1).max(200).optional(),
  activeReadSecondsDelta: z.number().int().min(0).max(600).optional(),
  popoverOpenDelta: z.number().int().min(0).max(50).optional(),
  labInteractDelta: z.number().int().min(0).max(100).optional(),
  quickCheckCompletedDelta: z.number().int().min(0).max(20).optional(),
  quickCheckCorrectDelta: z.number().int().min(0).max(20).optional(),
  lastPathId: z.string().trim().min(1).max(128).optional().nullable(),
  lastNodeId: z.string().trim().min(1).max(128).optional().nullable(),
});

function mergeUniqueStrings(existing: readonly string[], incoming: readonly string[]): string[] {
  const seen = new Set(existing);
  for (const item of incoming) {
    if (item && !seen.has(item)) {
      seen.add(item);
    }
  }
  return Array.from(seen).slice(0, 200);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope')?.trim();
    const lessonId = searchParams.get('lessonId')?.trim();

    if (scope === 'book' || !lessonId) {
      const items = await prisma.handoutReadingProgress.findMany({
        where: { userId: session.user.id },
        orderBy: { lastReadAt: 'desc' },
      });
      return NextResponse.json({
        items,
        latest: items[0] ?? null,
      });
    }

    const progress = await prisma.handoutReadingProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId,
        },
      },
    });

    return NextResponse.json({ progress });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Handout Progress GET] Error:', error);
    return NextResponse.json({ error: '读取讲义阅读进度失败' }, { status: 500 });
  }
}

async function upsertProgress(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const json = await request.json().catch(() => null);
    const parsed = progressMutationSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? '阅读进度参数无效' },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const existing = await prisma.handoutReadingProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: data.lessonId,
        },
      },
    });

    const mergedAnchors = mergeUniqueStrings(
      existing?.readSectionAnchors ?? [],
      data.readSectionAnchors ?? [],
    );
    const mergedBlocks = mergeUniqueStrings(
      existing?.completedBlockIds ?? [],
      data.completedBlockIds ?? [],
    );
    const scrollPercent = Math.max(existing?.scrollPercent ?? 0, data.scrollPercent ?? 0);
    const sectionCoverage =
      data.totalSections && data.totalSections > 0
        ? Math.round((mergedAnchors.length / data.totalSections) * 100)
        : 0;
    const completionPercent = Math.min(
      100,
      Math.max(existing?.completionPercent ?? 0, sectionCoverage, scrollPercent >= 92 ? 100 : scrollPercent),
    );

    const progress = await prisma.handoutReadingProgress.upsert({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: data.lessonId,
        },
      },
      create: {
        userId: session.user.id,
        lessonId: data.lessonId,
        lastSectionAnchor: data.lastSectionAnchor ?? null,
        lastStepId: data.lastStepId ?? null,
        readSectionAnchors: mergedAnchors,
        completedBlockIds: mergedBlocks,
        scrollPercent,
        completionPercent,
        activeReadSeconds: data.activeReadSecondsDelta ?? 0,
        popoverOpenCount: data.popoverOpenDelta ?? 0,
        labInteractCount: data.labInteractDelta ?? 0,
        quickCheckCompletedCount: data.quickCheckCompletedDelta ?? 0,
        quickCheckCorrectCount: data.quickCheckCorrectDelta ?? 0,
        lastPathId: data.lastPathId ?? null,
        lastNodeId: data.lastNodeId ?? null,
        lastReadAt: new Date(),
      },
      update: {
        ...(data.lastSectionAnchor !== undefined
          ? { lastSectionAnchor: data.lastSectionAnchor }
          : {}),
        ...(data.lastStepId !== undefined ? { lastStepId: data.lastStepId } : {}),
        readSectionAnchors: mergedAnchors,
        completedBlockIds: mergedBlocks,
        scrollPercent,
        completionPercent,
        activeReadSeconds: { increment: data.activeReadSecondsDelta ?? 0 },
        popoverOpenCount: { increment: data.popoverOpenDelta ?? 0 },
        labInteractCount: { increment: data.labInteractDelta ?? 0 },
        quickCheckCompletedCount: { increment: data.quickCheckCompletedDelta ?? 0 },
        quickCheckCorrectCount: { increment: data.quickCheckCorrectDelta ?? 0 },
        ...(data.lastPathId !== undefined ? { lastPathId: data.lastPathId } : {}),
        ...(data.lastNodeId !== undefined ? { lastNodeId: data.lastNodeId } : {}),
        lastReadAt: new Date(),
      },
    });

    // When invoked from an adaptive learning path and targeting a real knowledge node, sync KnowledgeProgress safely
    if (data.lastNodeId) {
      const knowledgeNode = await prisma.knowledgeNode.findUnique({
        where: { id: data.lastNodeId },
        select: { id: true },
      });
      if (knowledgeNode) {
        const isComplete = completionPercent >= 80;
        await prisma.knowledgeProgress.upsert({
          where: {
            userId_nodeId: {
              userId: session.user.id,
              nodeId: knowledgeNode.id,
            },
          },
          create: {
            userId: session.user.id,
            nodeId: knowledgeNode.id,
            progress: completionPercent,
            status: isComplete ? 'COMPLETED' : completionPercent > 0 ? 'IN_PROGRESS' : 'NOT_STARTED',
            timeSpent: data.activeReadSecondsDelta ?? 0,
            completedAt: isComplete ? new Date() : null,
          },
          update: {
            lastVisited: new Date(),
            progress: completionPercent,
            timeSpent: { increment: data.activeReadSecondsDelta ?? 0 },
            ...(isComplete
              ? { status: 'COMPLETED', completedAt: new Date() }
              : completionPercent > 0
                ? { status: 'IN_PROGRESS' }
                : {}),
          },
        });
      }
    }

    return NextResponse.json({
      progress,
      pathAdvanceSuggested: completionPercent >= 80,
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Handout Progress Mutation] Error:', error);
    return NextResponse.json({ error: '更新讲义阅读进度失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return upsertProgress(request);
}

export async function PATCH(request: NextRequest) {
  return upsertProgress(request);
}
