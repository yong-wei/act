import { NextResponse, type NextRequest } from 'next/server';
import { AuthTrack, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdminSession } from '@/lib/admin';

const updateLocalUserSchema = z.object({
  isActive: z.boolean().optional(),
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email('邮箱格式无效').nullable().optional(),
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
  const rawBody = await request.json().catch(() => null);
  const parsed = updateLocalUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: '请求参数格式无效' }, { status: 400 });
  }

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
    return NextResponse.json({ error: '认证账号由统一身份中心管理' }, { status: 410 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.email !== undefined ? { email: parsed.data.email } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        loginName: true,
        authTrack: true,
        isActive: true,
        role: true,
      },
    });
    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: '邮箱已被其他用户使用' }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(
  _request?: Request,
  _context?: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  return NextResponse.json({ error: '认证账号由统一身份中心管理' }, { status: 410 });
}
