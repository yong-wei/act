import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import {
  deleteControlWorkbenchSnapshot,
  updateControlWorkbenchSnapshot,
  workbenchSnapshotUpdateSchema,
} from '@/features/control-workbench/persistence/cloud-store';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ snapshotId: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { snapshotId } = await context.params;
    const body = await request.json();
    const parsed = workbenchSnapshotUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '快照更新载荷无效', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const outcome = await updateControlWorkbenchSnapshot({
      userId: session.user.id,
      snapshotId,
      payload: parsed.data,
    });
    if (outcome.status === 'not_found') {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }
    if (outcome.status === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ snapshot: outcome.snapshot });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '更新工作台快照失败' },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ snapshotId: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { snapshotId } = await context.params;
    const outcome = await deleteControlWorkbenchSnapshot({
      userId: session.user.id,
      snapshotId,
    });
    if (outcome.status === 'not_found') {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }
    if (outcome.status === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '删除工作台快照失败' },
      { status: 500 },
    );
  }
}
