import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import {
  getControlWorkbenchState,
  upsertControlWorkbenchState,
  workbenchStatePayloadSchema,
} from '@/features/control-workbench/persistence/cloud-store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scopeKey = searchParams.get('scopeKey')?.trim() || 'default';
    const state = await getControlWorkbenchState({
      userId: session.user.id,
      scopeKey,
    });
    return NextResponse.json({ state });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '读取工作台状态失败' },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = workbenchStatePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '工作台状态载荷无效', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const state = await upsertControlWorkbenchState({
      userId: session.user.id,
      payload: parsed.data,
    });
    return NextResponse.json({ state });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '保存工作台状态失败' },
      { status: 500 },
    );
  }
}
