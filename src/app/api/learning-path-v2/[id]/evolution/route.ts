import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  applyEvolutionActionV2,
  createPathV2,
  getPathV2WithSync,
} from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const EvolutionActionSchema = z.object({
  action: z.enum(['adopt', 'dismiss', 'extend_next']),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = EvolutionActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '进化操作参数无效' }, { status: 400 });
  }

  const { id } = await context.params;
  if (parsed.data.action === 'extend_next') {
    const existing = await getPathV2WithSync(id, session.user.id);
    if (!existing) {
      return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
    }
    const suggestion = existing.record.payload.nextExtensionSuggestion;
    const created = await createPathV2(session.user.id, session.user.role, {
      entryMode: suggestion?.entryMode ?? 'weakness',
      vesselKey: suggestion?.vesselKey,
      volumeId: suggestion?.volumeId,
      archetype: existing.record.payload.archetype,
      sessionMinutes: existing.record.payload.sessionMinutes,
    });
    return NextResponse.json({ path: created, extended: true }, { status: 201 });
  }

  const updated = await applyEvolutionActionV2(
    id,
    session.user.id,
    parsed.data.action,
  );
  if (!updated) {
    return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
  }
  return NextResponse.json({ path: updated });
}
