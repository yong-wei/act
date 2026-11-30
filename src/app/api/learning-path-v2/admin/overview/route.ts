import { NextResponse } from 'next/server';

import { getAdminPathsOverviewV2 } from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '仅管理员可查看全量学习路径数据' }, { status: 403 });
  }

  const url = new URL(request.url);
  const studentId = url.searchParams.get('studentId')?.trim() || undefined;
  const overview = await getAdminPathsOverviewV2(studentId);
  return NextResponse.json(overview);
}
