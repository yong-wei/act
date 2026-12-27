
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ResourceType, InteractiveCategory, Prisma } from '@prisma/client';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const category = searchParams.get('category');
  const includeTeacherOnly = searchParams.get('includeTeacherOnly');

  const where: Prisma.TeachingResourceWhereInput = {};

  // 类型筛选
  if (type) {
    where.type = type as ResourceType;
  }

  // 分类筛选
  if (category) {
    where.category = category as InteractiveCategory;
  }

  // 权限筛选：
  // - 非教师/管理员仅可读取 teacherOnly=false（禁止 includeTeacherOnly 越权绕过）
  // - 教师可读取公开资源与本人创建的 teacherOnly 资源，不能读取他人 teacherOnly 资源
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;
  const userId = session?.user?.id;

  if (role === 'ADMIN') {
    if (includeTeacherOnly === 'false') {
      where.teacherOnly = false;
    }
  } else if (role === 'TEACHER' && userId) {
    if (includeTeacherOnly === 'true') {
      where.OR = [
        { teacherOnly: false },
        { teacherOnly: true, authorId: userId },
      ];
    } else {
      where.OR = [
        { teacherOnly: false },
        { teacherOnly: true, authorId: userId },
      ];
    }
  } else {
    where.teacherOnly = false;
  }

  try {
    const resources = await prisma.teachingResource.findMany({
      where,
      orderBy: [
        { category: 'asc' },
        { displayOrder: 'asc' },
        { updatedAt: 'desc' },
      ],
      select: {
        id: true,
        title: true,
        displayName: true,
        description: true,
        type: true,
        category: true,
        registryId: true,
        teacherOnly: true,
        displayOrder: true,
        config: true,
        updatedAt: true,
      },
    });
    return NextResponse.json(resources);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error fetching resources:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await request.json();
    const { title, description, type, content, registryId, config } = body;

    const resource = await prisma.teachingResource.create({
      data: {
        title,
        description,
        type,
        content,
        registryId,
        config: config || {},
        authorId: user.id
      }
    });

    return NextResponse.json(resource);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error creating resource:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
