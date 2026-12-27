import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { buildWorkbookBuffer } from '@/lib/server-spreadsheet';

export const dynamic = 'force-dynamic';

/**
 * 教师端学生批量导入模板下载
 *
 * GET /api/teacher/classes/[classId]/students/template
 *
 * 严格遵循教师无改密/设密权限边界：模板不包含任何密码列。
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ classId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;

    const classInfo = await prisma.class.findFirst({
      where: {
        id: classId,
        ...(session.user.role === 'ADMIN' ? {} : { teacherId: session.user.id }),
      },
      select: { id: true, name: true },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    const rows: string[][] = [
      ['学号', '姓名', '专业', '年级', '邮箱'],
      ['20240001', '张三', '自动化', '2024', 'zhangsan@example.com'],
      ['20240002', '李四', '船舶与海洋工程', '2024', ''],
    ];

    const buffer = await buildWorkbookBuffer('学生导入模板', rows);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename="students-import-template.xlsx"',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error generating teacher student import template:', error);
    return NextResponse.json({ error: '生成模板失败' }, { status: 500 });
  }
}
