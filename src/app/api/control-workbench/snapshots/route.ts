import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import {
  createControlWorkbenchSnapshot,
  listControlWorkbenchSnapshots,
  workbenchSnapshotCreateSchema,
} from '@/features/control-workbench/persistence/cloud-store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scopeKey = searchParams.get('scopeKey')?.trim() || undefined;
    const snapshots = await listControlWorkbenchSnapshots({
      userId: session.user.id,
      scopeKey,
    });
    return NextResponse.json({ snapshots });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '读取工作台快照失败' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = workbenchSnapshotCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '工作台快照参数无效', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const snapshot = await createControlWorkbenchSnapshot({
      userId: session.user.id,
      payload: parsed.data,
    });
    return NextResponse.json({ snapshot }, { status: 201 });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '创建工作台快照失败' },
      { status: 500 },
    );
  }
}
