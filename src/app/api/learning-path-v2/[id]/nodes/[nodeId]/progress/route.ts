import { NextResponse } from 'next/server';
import { z } from 'zod';

import { EvidenceRequiredError, recordNodeProgressV2 } from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NodeProgressSchema = z.object({
  action: z.enum([
    'start',
    'complete',
    'skip',
    'reopen',
    'quickcheck_wrong',
    'quickcheck_pass',
  ]),
  reason: z.string().max(240).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; nodeId: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = NodeProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '节点状态参数无效' }, { status: 400 });
  }

  const { id, nodeId } = await context.params;
  const decodedNodeId = decodeURIComponent(nodeId);
  try {
    const result = await recordNodeProgressV2(
      id,
      session.user.id,
      session.user.role,
      decodedNodeId,
      parsed.data,
    );
    if (!result) {
      return NextResponse.json({ error: '未找到学习路径' }, { status: 404 });
    }

    return NextResponse.json({
      path: result.record,
      addedDetours: result.addedDetours,
    });
  } catch (error) {
    if (error instanceof EvidenceRequiredError) {
      return NextResponse.json(
        { error: error.message, code: 'EVIDENCE_REQUIRED' },
        { status: 422 },
      );
    }
    throw error;
  }
}
