import { NextResponse, type NextRequest } from 'next/server';
import { AuthTrack, Prisma, UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdminSession } from '@/lib/admin';
import { normalizeAdminUsersQueryContract } from '@/lib/api-ui-contracts';
import { buildLoginName, SchoolIdentityError } from '@/lib/school-identity';
import { initializeUserProgress } from '@/lib/user-sync';

const createLocalUserSchema = z.object({
  name: z.string().trim().min(1, '请输入姓名').max(80),
  role: z.nativeEnum(UserRole),
  schoolId: z.string().trim().min(1).optional(),
  schoolPrefix: z.string().trim().min(1).optional(),
  studentNumber: z.string().trim().optional(),
  employeeNumber: z.string().trim().optional(),
  email: z.string().trim().email('邮箱格式无效').optional().or(z.literal('')),
  className: z.string().trim().max(80).optional(),
  password: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const session = await requireAdminSession();

  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = normalizeAdminUsersQueryContract({
    q: searchParams.get('q'),
    search: searchParams.get('search'),
    role: searchParams.get('role'),
    accountSource: searchParams.get('accountSource'),
    source: searchParams.get('source'),
    page: searchParams.get('page'),
    pageSize: searchParams.get('pageSize'),
    action: searchParams.get('action'),
    targetId: searchParams.get('targetId'),
    userId: searchParams.get('userId'),
  });
  const schoolId = searchParams.get('schoolId')?.trim() || null;

  const where: Prisma.UserWhereInput = {};
  if (query.role !== 'ALL') {
    where.role = query.role;
  }
  if (query.accountSource !== 'ALL') {
    where.accountSource = query.accountSource;
  }
  if (schoolId) {
    where.schoolId = schoolId;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { loginName: { contains: query.search, mode: 'insensitive' } },
      { employeeNumber: { contains: query.search, mode: 'insensitive' } },
      { profile: { is: { studentNumber: { contains: query.search } } } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        profile: {
          select: {
            studentNumber: true,
            className: true,
          },
        },
        school: {
          select: {
            id: true,
            code: true,
            name: true,
            prefix: true,
            authTrack: true,
          },
        },
      },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return NextResponse.json({
    total,
    page: query.page,
    pageSize: query.pageSize,
    query: {
      search: query.search,
      role: query.role,
      accountSource: query.accountSource,
      schoolId,
      action: query.action,
      targetId: query.targetId,
      source: query.source,
    },
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      employeeNumber: user.employeeNumber,
      loginName: user.loginName ?? null,
      authTrack: user.authTrack ?? AuthTrack.LOCAL_CREDENTIALS,
      isActive: user.isActive ?? true,
      mustChangePassword: user.mustChangePassword ?? false,
      schoolId: user.schoolId ?? null,
      school: user.school ?? null,
      role: user.role,
      accountSource: user.accountSource ?? 'PLATFORM',
      createdAt: user.createdAt,
      profile: user.profile,
    })),
  });
}

class UserCreateSchoolConflictError extends Error {
  constructor(
    public readonly code: 'SCHOOL_UNAVAILABLE' | 'SCHOOL_PREFIX_CHANGED',
    message: string,
  ) {
    super(message);
    this.name = 'UserCreateSchoolConflictError';
  }
}

export async function POST(request: NextRequest) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = createLocalUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { schoolId, schoolPrefix, name, role, studentNumber, employeeNumber, email, className, password } = parsed.data;

  if (!schoolId && !schoolPrefix) {
    return NextResponse.json({ error: '认证账号由统一身份中心管理' }, { status: 410 });
  }

  const school = await prisma.school.findFirst({
    where: schoolId
      ? { id: schoolId }
      : { prefix: schoolPrefix!.trim().toLowerCase() },
  });
  if (!school) {
    return NextResponse.json({ error: '所属学校不存在' }, { status: 404 });
  }

  if (school.authTrack === AuthTrack.CENTRAL_OIDC) {
    return NextResponse.json({ error: '校内统一身份账号由统一身份中心管理' }, { status: 410 });
  }

  if (!school.isActive) {
    return NextResponse.json({ error: '该学校已停用，无法新建账号' }, { status: 409 });
  }

  const memberId = (role === UserRole.STUDENT ? studentNumber : employeeNumber)?.trim() ?? '';
  if (!memberId) {
    return NextResponse.json(
      { error: role === UserRole.STUDENT ? '请输入学号' : '请输入工号' },
      { status: 400 },
    );
  }

  let loginName: string;
  try {
    loginName = buildLoginName(school.prefix, memberId);
  } catch (error) {
    if (error instanceof SchoolIdentityError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
    }
    throw error;
  }

  const rawPassword = password && password.length > 0 ? password : '123456';
  if (rawPassword.length < 6) {
    return NextResponse.json({ error: '密码长度至少为 6 位' }, { status: 400 });
  }

  const normalizedEmail = email?.trim() || null;
  const existingConflict = await prisma.user.findFirst({
    where: {
      OR: [
        { loginName },
        ...(normalizedEmail ? [{ email: { equals: normalizedEmail, mode: 'insensitive' as const } }] : []),
      ],
    },
    select: { id: true, loginName: true },
  });
  if (existingConflict) {
    return NextResponse.json(
      {
        error: existingConflict.loginName === loginName
          ? `登录名 "${loginName}" 已存在`
          : '邮箱已被其他账号使用',
      },
      { status: 409 },
    );
  }

  const passwordHash = await hash(rawPassword, 10);

  try {
    const createdUser = await prisma.$transaction(async (tx) => {
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext('act:admin:schools:governance'))`;
      }
      if (typeof tx.school?.findUnique === 'function') {
        const currentSchool = await tx.school.findUnique({
          where: { id: school.id },
          select: { prefix: true, isActive: true, authTrack: true },
        });
        if (currentSchool !== undefined) {
          if (!currentSchool || !currentSchool.isActive || currentSchool.authTrack === AuthTrack.CENTRAL_OIDC) {
            throw new UserCreateSchoolConflictError('SCHOOL_UNAVAILABLE', '目标学校不可用或已停用');
          }
          if (currentSchool.prefix !== school.prefix) {
            throw new UserCreateSchoolConflictError('SCHOOL_PREFIX_CHANGED', '学校前缀已变更，请刷新后重试');
          }
        }
      }
      const user = await tx.user.create({
        data: {
          name,
          role,
          email: normalizedEmail,
          schoolId: school.id,
          loginName,
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
          accountSource: 'PLATFORM',
          employeeNumber: role === UserRole.STUDENT ? null : memberId,
          passwordHash,
          isActive: true,
          mustChangePassword: rawPassword === '123456',
          ...(role === UserRole.STUDENT
            ? {
                profile: {
                  create: {
                    studentNumber: memberId,
                    className: className || null,
                    techScore: 0,
                    ethicsScore: 100,
                  },
                },
              }
            : {}),
        },
        include: {
          profile: {
            select: {
              studentNumber: true,
              className: true,
            },
          },
          school: {
            select: {
              id: true,
              code: true,
              name: true,
              prefix: true,
              authTrack: true,
            },
          },
        },
      });

      if (role === UserRole.STUDENT) {
        await initializeUserProgress(user.id, tx);
      }

      return user;
    });

    return NextResponse.json({
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        employeeNumber: createdUser.employeeNumber,
        loginName: createdUser.loginName,
        authTrack: createdUser.authTrack,
        isActive: createdUser.isActive,
        mustChangePassword: createdUser.mustChangePassword,
        schoolId: createdUser.schoolId,
        school: createdUser.school,
        role: createdUser.role,
        accountSource: createdUser.accountSource,
        createdAt: createdUser.createdAt,
        profile: createdUser.profile,
      },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof UserCreateSchoolConflictError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: '登录名、邮箱或工号已存在' }, { status: 409 });
    }
    throw error;
  }
}
