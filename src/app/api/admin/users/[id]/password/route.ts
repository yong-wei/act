import { NextResponse, type NextRequest } from 'next/server';
import { AuthTrack } from '@prisma/client';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdminSession } from '@/lib/admin';

const adminResetPasswordSchema = z.object({
  resetToDefault: z.boolean().optional().default(false),
  password: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      authTrack: true,
      accounts: {
        where: { provider: 'platform' },
        select: { id: true },
      },
    },
  });

  if (!target) {
    return NextResponse.json({ error: '账号不存在' }, { status: 404 });
  }

  if (target.authTrack === AuthTrack.CENTRAL_OIDC || target.accounts.length > 0) {
    return NextResponse.json({ error: '密码由统一身份中心管理' }, { status: 410 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = adminResetPasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: '请求参数格式无效' }, { status: 400 });
  }

  const nextPassword = parsed.data.resetToDefault ? '123456' : (parsed.data.password ?? '');
  if (nextPassword.length < 6) {
    return NextResponse.json({ error: '新密码长度至少为 6 位' }, { status: 400 });
  }

  const passwordHash = await hash(nextPassword, 10);
  await prisma.user.update({
    where: { id },
    data: {
      passwordHash,
      mustChangePassword: parsed.data.resetToDefault,
    },
  });

  return NextResponse.json({ success: true });
}
