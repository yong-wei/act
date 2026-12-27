import { NextResponse } from 'next/server';
import { AuthTrack } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';

const passwordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(6, '新密码至少 6 位')
    .max(128, '新密码长度不能超过 128 位'),
});

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      authTrack: true,
      loginName: true,
      passwordHash: true,
      mustChangePassword: true,
      school: {
        select: {
          name: true,
          prefix: true,
        },
      },
      accounts: {
        where: { provider: 'platform' },
        select: { id: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  }

  const isCentralOidc =
    user.authTrack === AuthTrack.CENTRAL_OIDC || user.accounts.length > 0;

  return NextResponse.json({
    authTrack: isCentralOidc ? AuthTrack.CENTRAL_OIDC : AuthTrack.LOCAL_CREDENTIALS,
    canChangePassword: !isCentralOidc,
    hasPassword: Boolean(user.passwordHash),
    mustChangePassword: Boolean(user.mustChangePassword),
    loginName: user.loginName ?? null,
    schoolName: user.school?.name ?? null,
  });
}

export async function PATCH(request: Request) {
  const session = await getServerAuthSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      authTrack: true,
      passwordHash: true,
      accounts: {
        where: { provider: 'platform' },
        select: { id: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  }

  if (user.authTrack === AuthTrack.CENTRAL_OIDC || user.accounts.length > 0) {
    return NextResponse.json(
      { error: '校内账号请通过统一身份中心修改或重置密码' },
      { status: 410 },
    );
  }

  const json = await request.json().catch(() => null);
  const validation = passwordSchema.safeParse(json);

  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0]?.message ?? '请求参数无效' },
      { status: 400 },
    );
  }

  const { currentPassword, newPassword } = validation.data;

  if (user.passwordHash) {
    if (!currentPassword) {
      return NextResponse.json({ error: '请输入当前密码' }, { status: 400 });
    }

    const isValid = await compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: '当前密码不正确' }, { status: 400 });
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: '新密码不能与当前密码相同' },
        { status: 400 },
      );
    }
  }

  const passwordHash = await hash(newPassword, 10);
  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      passwordHash,
      mustChangePassword: false,
    },
  });

  return NextResponse.json({ success: true });
}
