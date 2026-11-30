import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  deletePathV2,
  getPathV2WithSync,
  updatePathV2Settings,
} from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const PatchPathSchema = z.object({
  archetype: z
    .enum(['pbl-engineering', 'systematic-mastery', 'diagnostic-sprint'])
    .optional(),
  sessionMinutes: z.union([z.literal(25), z.literal(45), z.literal(90)]).optional(),
  pathStatus: z.enum(['active', 'archived', 'sandbox']).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await getPathV2WithSync(id, session.user.id);
  if (!result) {
    return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
  }
  return NextResponse.json({
    path: result.record,
    coldStartStage: result.signals.coldStartStage,
    totalEvidenceCount: result.signals.totalEvidenceCount,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchPathSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '更新参数无效' }, { status: 400 });
  }

  const { id } = await context.params;
  const updated = await updatePathV2Settings(
    id,
    session.user.id,
    session.user.role,
    parsed.data,
  );
  if (!updated) {
    return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
  }
  return NextResponse.json({ path: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deletePathV2(id, session.user.id);
  if (!deleted) {
    return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
