import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  return NextResponse.json(
    {
      error: '平台已关闭开放注册，请通过统一身份中心或教师/管理员导入开通账号',
    },
    { status: 403 },
  );
}
