import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { resolveStudentVisibleIndexedResource } from '@/features/knowledge/resource-index/public-api';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const resource = await prisma.teachingResource.findUnique({
      where: { id: params.id }
    });

    if (!resource) {
      const indexedResource = resolveStudentVisibleIndexedResource(params.id);
      if (indexedResource) {
        return NextResponse.json(indexedResource);
      }
      return NextResponse.json({ error: 'Resource not found' }, { status: 404 });
    }

    if (resource.teacherOnly) {
      const session = await getServerSession(authOptions);
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      if (session.user.role !== 'ADMIN' && resource.authorId !== session.user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    return NextResponse.json(resource);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error fetching resource:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 检查权限：仅 TEACHER 或 ADMIN 可编辑
    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const existing = await prisma.teachingResource.findUnique({
      where: { id: params.id },
      select: { id: true, authorId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Resource not found' }, { status: 404 });
    }
    if (session.user.role !== 'ADMIN' && existing.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { displayName, description } = body;

    const resource = await prisma.teachingResource.update({
      where: { id: params.id },
      data: {
        ...(displayName !== undefined && { displayName }),
        ...(description !== undefined && { description }),
      },
    });

    return NextResponse.json(resource);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error updating resource:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
