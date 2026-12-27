import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { AuthTrack, Prisma, UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  ClassEnrollmentWindowError,
  openClassEnrollmentWindow,
} from '@/lib/class-enrollment-window';
import { requestCumulativeLearnerReconciliation } from '@/lib/data-governance/cumulative-snapshot-jobs';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';
import {
  buildLoginName,
  ensureDefaultInternalSchool,
  LOCAL_MEMBER_ID_REGEX,
  SchoolIdentityError,
} from '@/lib/school-identity';
import { loadFirstWorksheetRows } from '@/lib/server-spreadsheet';
import { initializeUserProgress } from '@/lib/user-sync';

export const dynamic = 'force-dynamic';

type ResolvedSchool = {
  id: string;
  code: string;
  name: string;
  prefix: string;
  authTrack: AuthTrack;
  isInternal: boolean;
  isActive: boolean;
};

type ParsedImportRow = {
  rowNumber: number;
  studentNumber: string;
  name: string;
  major: string;
  year: string;
  email: string;
};

export type ProvisionedCredentialReceipt = {
  loginName: string;
  name: string;
  studentNumber: string;
  initialPassword: string;
};

const PASSWORD_FORBIDDEN_HEADERS = new Set([
  '密码',
  '初始密码',
  '默认密码',
  '登录密码',
  'password',
  'initialpassword',
  'defaultpassword',
  'pwd',
]);

const HEADER_ALIASES = {
  studentNumber: [
    '学号',
    'studentnumber',
    'student_number',
    'studentid',
    'student_id',
    '账号',
  ],
  name: ['姓名', 'name', 'studentname', '学生姓名'],
  major: ['专业', 'major'],
  year: ['年级', 'year', 'grade'],
  email: ['邮箱', 'email', 'mail'],
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INITIAL_PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();
}

function normalizeCell(value: unknown): string {
  return String(value ?? '').trim();
}

function pickRandomChar(alphabet: string): string {
  const maxValid = Math.floor(256 / alphabet.length) * alphabet.length;
  while (true) {
    const byte = randomBytes(1)[0]!;
    if (byte < maxValid) {
      return alphabet[byte % alphabet.length]!;
    }
  }
}

function generateCryptographicInitialPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const chars = [
    pickRandomChar(upper),
    pickRandomChar(lower),
    pickRandomChar(digits),
  ];
  while (chars.length < length) {
    chars.push(pickRandomChar(INITIAL_PASSWORD_ALPHABET));
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const maxValid = Math.floor(256 / (i + 1)) * (i + 1);
    let swapIndex = 0;
    while (true) {
      const byte = randomBytes(1)[0]!;
      if (byte < maxValid) {
        swapIndex = byte % (i + 1);
        break;
      }
    }
    const tmp = chars[i]!;
    chars[i] = chars[swapIndex]!;
    chars[swapIndex] = tmp;
  }
  return chars.join('');
}

function buildHeaderIndexes(headerRow: unknown[]) {
  const normalizedHeaders = headerRow.map(normalizeHeader);
  const findIndexByAliases = (aliases: readonly string[]) =>
    normalizedHeaders.findIndex((cell) => aliases.includes(cell));

  return {
    hasForbiddenPasswordColumn: normalizedHeaders.some((cell) =>
      PASSWORD_FORBIDDEN_HEADERS.has(cell),
    ),
    studentNumber: findIndexByAliases(HEADER_ALIASES.studentNumber),
    name: findIndexByAliases(HEADER_ALIASES.name),
    major: findIndexByAliases(HEADER_ALIASES.major),
    year: findIndexByAliases(HEADER_ALIASES.year),
    email: findIndexByAliases(HEADER_ALIASES.email),
  };
}

/**
 * 教师端 Excel 批量导入并开通学生账号 API
 *
 * POST /api/teacher/classes/[classId]/students/import
 *
 * 严格边界：
 * - 拒绝包含任何密码列的上传文件（400）
 * - 仅在本班级所属学校内匹配已有学生，禁止跨班拉取（其他教师在读学生）
 * - 外校（LOCAL_CREDENTIALS）新生自动生成随机初始密码并在本次响应一次性返回
 * - 校内（CENTRAL_OIDC）新生创建预绑定账号，待统一身份中心首次登录自动认领
 */
export async function POST(
  request: Request,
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
      select: {
        id: true,
        name: true,
        teacherId: true,
        schoolId: true,
        isActive: true,
        school: {
          select: {
            id: true,
            code: true,
            name: true,
            prefix: true,
            authTrack: true,
            isInternal: true,
            isActive: true,
          },
        },
        teacher: {
          select: {
            school: {
              select: {
                id: true,
                code: true,
                name: true,
                prefix: true,
                authTrack: true,
                isInternal: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    if (classInfo.isActive === false) {
      return NextResponse.json({ error: '班级已归档，不能导入学生' }, { status: 409 });
    }

    let school: ResolvedSchool | null = classInfo.school ?? classInfo.teacher?.school ?? null;
    if (!school && (prisma as unknown as { school?: unknown }).school) {
      const defaultSchool = await ensureDefaultInternalSchool(prisma as never);
      school = {
        ...defaultSchool,
        name: defaultSchool.name,
      };
    }

    if (!school) {
      return NextResponse.json(
        { error: '班级未关联所属学校，请联系管理员配置' },
        { status: 400 },
      );
    }

    if (school.isActive === false) {
      return NextResponse.json(
        { error: '所属学校已停用，无法导入学生' },
        { status: 409 },
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '请上传Excel文件' }, { status: 400 });
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx')) {
      return NextResponse.json(
        { error: '请上传Excel文件（.xlsx格式）' },
        { status: 400 },
      );
    }

    let data: unknown[][] | null;
    try {
      data = await loadFirstWorksheetRows(await file.arrayBuffer());
    } catch {
      return NextResponse.json(
        { error: 'Excel文件无法解析或格式不正确' },
        { status: 400 },
      );
    }

    if (!data || data.length < 2) {
      return NextResponse.json(
        { error: 'Excel文件为空或格式不正确' },
        { status: 400 },
      );
    }

    const headerRow = data[0] ?? [];
    const headerIndexes = buildHeaderIndexes(headerRow);

    if (headerIndexes.hasForbiddenPasswordColumn) {
      return NextResponse.json(
        { error: '教师端导入不支持设置或修改学生密码' },
        { status: 400 },
      );
    }

    if (headerIndexes.studentNumber === -1) {
      return NextResponse.json(
        { error: '模板缺少必填列：学号' },
        { status: 400 },
      );
    }

    const parsedRows: ParsedImportRow[] = [];
    for (let i = 1; i < data.length; i += 1) {
      const row = data[i] ?? [];
      const studentNumber = normalizeCell(row[headerIndexes.studentNumber]);
      const name = headerIndexes.name >= 0 ? normalizeCell(row[headerIndexes.name]) : '';
      const major = headerIndexes.major >= 0 ? normalizeCell(row[headerIndexes.major]) : '';
      const year = headerIndexes.year >= 0 ? normalizeCell(row[headerIndexes.year]) : '';
      const email = headerIndexes.email >= 0 ? normalizeCell(row[headerIndexes.email]) : '';

      if (!studentNumber && !name && !major && !year && !email) {
        continue;
      }

      parsedRows.push({
        rowNumber: i + 1,
        studentNumber,
        name,
        major,
        year,
        email,
      });
    }

    if (parsedRows.length === 0) {
      return NextResponse.json({ error: '未找到有效的学号数据' }, { status: 400 });
    }

    const results = {
      success: [] as string[],
      failed: [] as { studentNumber: string; reason: string }[],
      provisionedCredentials: [] as ProvisionedCredentialReceipt[],
    };

    const seenStudentNumbers = new Set<string>();
    const seenEmails = new Set<string>();

    for (const row of parsedRows) {
      const displayId = row.studentNumber || `第${row.rowNumber}行`;

      if (!row.studentNumber) {
        results.failed.push({ studentNumber: displayId, reason: '学号不能为空' });
        continue;
      }

      if (row.studentNumber.includes('_') || !LOCAL_MEMBER_ID_REGEX.test(row.studentNumber)) {
        results.failed.push({
          studentNumber: row.studentNumber,
          reason: '学号仅支持 1-48 位字母、数字、点或连字符（禁止包含下划线）',
        });
        continue;
      }

      let loginName: string;
      try {
        loginName = buildLoginName(school.prefix, row.studentNumber);
      } catch (error) {
        results.failed.push({
          studentNumber: row.studentNumber,
          reason: error instanceof SchoolIdentityError ? error.message : '学号格式无效',
        });
        continue;
      }

      const normalizedStudentKey = row.studentNumber.toLowerCase();
      if (seenStudentNumbers.has(normalizedStudentKey)) {
        results.failed.push({
          studentNumber: row.studentNumber,
          reason: '表格中存在重复学号',
        });
        continue;
      }
      seenStudentNumbers.add(normalizedStudentKey);

      if (row.email) {
        if (!EMAIL_REGEX.test(row.email)) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '邮箱格式无效',
          });
          continue;
        }
        const emailKey = row.email.toLowerCase();
        if (seenEmails.has(emailKey)) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '表格中存在重复邮箱',
          });
          continue;
        }
        seenEmails.add(emailKey);
      }

      // 严格仅在当前学校作用域内查找已有账号
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { loginName },
            {
              schoolId: school.id,
              profile: {
                is: {
                  studentNumber: { equals: row.studentNumber, mode: 'insensitive' },
                },
              },
            },
          ],
        },
        select: {
          id: true,
          name: true,
          role: true,
          schoolId: true,
          loginName: true,
          profile: {
            select: {
              id: true,
              classId: true,
              studentNumber: true,
            },
          },
          studentEnrollmentWindows: {
            where: {
              status: 'ACTIVE',
              leftAt: null,
            },
            select: {
              id: true,
              classId: true,
              teacherId: true,
            },
          },
        },
      });

      if (existingUser) {
        if (existingUser.role !== UserRole.STUDENT) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '该账号不是学生',
          });
          continue;
        }

        if (existingUser.schoolId && existingUser.schoolId !== school.id) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '禁止跨校拉取学生',
          });
          continue;
        }

        const activeWindows = existingUser.studentEnrollmentWindows ?? [];
        if (
          activeWindows.some((win) => win.classId === classId)
          || (activeWindows.length === 0 && existingUser.profile?.classId === classId)
        ) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '已在本班级中',
          });
          continue;
        }

        if (activeWindows.some((win) => win.teacherId !== classInfo.teacherId)) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '该学生已在其他教师班级中，禁止跨班拉取',
          });
          continue;
        }

        if (activeWindows.some((win) => win.teacherId === classInfo.teacherId)) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '该学生当前已在您的其他班级中',
          });
          continue;
        }

        try {
          const outcome = await prisma.$transaction(async (tx) => {
            const opened = await openClassEnrollmentWindow(tx, {
              classData: {
                id: classInfo.id,
                name: classInfo.name,
                teacherId: classInfo.teacherId,
                schoolId: school.id,
              },
              studentUserId: existingUser.id,
              allowSameTeacherTransfer: false,
              allowCrossTeacherTransfer: false,
              endedReason: 'teacher-import',
              endedById: session.user.id,
            });
            if (opened.status === 'already-active') {
              return { status: 'already-active' as const };
            }

            if (row.major || row.year || !existingUser.profile?.studentNumber) {
              await tx.studentProfile.update({
                where: { userId: existingUser.id },
                data: {
                  ...(!existingUser.profile?.studentNumber ? { studentNumber: row.studentNumber } : {}),
                  ...(row.major ? { major: row.major } : {}),
                  ...(row.year ? { year: row.year } : {}),
                },
              });
            }

            await requestCumulativeLearnerReconciliation(tx, {
              userId: existingUser.id,
              classIds: [opened.previousClassId, classId].filter(
                (candidate): candidate is string => typeof candidate === 'string',
              ),
              reason: 'class-membership:teacher-import',
            });

            return { status: 'enrolled' as const };
          });

          if (outcome.status === 'already-active') {
            results.failed.push({
              studentNumber: row.studentNumber,
              reason: '已在本班级中',
            });
            continue;
          }

          results.success.push(row.studentNumber);
        } catch (error) {
          if (error instanceof ClassEnrollmentWindowError) {
            results.failed.push({
              studentNumber: row.studentNumber,
              reason: error.code === 'cross-teacher-stealing-forbidden'
                ? '该学生已在其他教师班级中，禁止跨班拉取'
                : error.message,
            });
          } else {
            results.failed.push({
              studentNumber: row.studentNumber,
              reason: '添加失败',
            });
          }
        }
        continue;
      }

      // 新开通账号：必须提供姓名
      if (!row.name) {
        results.failed.push({
          studentNumber: row.studentNumber,
          reason: '新开通学生账号必须提供姓名',
        });
        continue;
      }

      if (row.email) {
        const emailOwner = await prisma.user.findFirst({
          where: { email: { equals: row.email, mode: 'insensitive' } },
          select: { id: true },
        });
        if (emailOwner) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '邮箱已被其他账号使用',
          });
          continue;
        }
      }

      const isExternalTrack = school.authTrack === AuthTrack.LOCAL_CREDENTIALS;
      const initialPassword = isExternalTrack
        ? generateCryptographicInitialPassword(12)
        : null;
      const passwordHash = initialPassword
        ? await hash(initialPassword, 10)
        : null;

      try {
        await prisma.$transaction(async (tx) => {
          if (typeof tx.$executeRaw === 'function') {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext('act:admin:schools:governance'))`;
          }
          if (typeof tx.school?.findUnique === 'function') {
            const liveSchool = await tx.school.findUnique({
              where: { id: school.id },
              select: { prefix: true, isActive: true },
            });
            if (liveSchool !== undefined) {
              if (!liveSchool || !liveSchool.isActive) {
                throw new ClassEnrollmentWindowError(409, 'school-inactive', '所属学校已停用，无法导入新账号');
              }
              if (liveSchool.prefix !== school.prefix) {
                throw new ClassEnrollmentWindowError(409, 'school-prefix-changed', '学校前缀已变更，请刷新后重新导入');
              }
            }
          }

          const created = await tx.user.create({
            data: {
              name: row.name,
              role: UserRole.STUDENT,
              email: row.email || null,
              schoolId: school.id,
              loginName,
              authTrack: school.authTrack,
              accountSource: 'PLATFORM',
              passwordHash,
              isActive: true,
              mustChangePassword: isExternalTrack,
              profile: {
                create: {
                  studentNumber: row.studentNumber,
                  major: row.major || null,
                  year: row.year || null,
                  techScore: 0,
                  ethicsScore: 100,
                },
              },
            },
            select: { id: true },
          });

          await openClassEnrollmentWindow(tx, {
            classData: {
              id: classInfo.id,
              name: classInfo.name,
              teacherId: classInfo.teacherId,
              schoolId: school.id,
            },
            studentUserId: created.id,
            allowSameTeacherTransfer: false,
            allowCrossTeacherTransfer: false,
            endedReason: 'teacher-import',
            endedById: session.user.id,
          });

          await initializeUserProgress(created.id, tx);

          await requestCumulativeLearnerReconciliation(tx, {
            userId: created.id,
            classIds: [classId],
            reason: 'class-membership:teacher-import',
          });
        });

        results.success.push(row.studentNumber);
        if (isExternalTrack && initialPassword) {
          results.provisionedCredentials.push({
            loginName,
            name: row.name,
            studentNumber: row.studentNumber,
            initialPassword,
          });
        }
      } catch (error) {
        if (error instanceof ClassEnrollmentWindowError) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: error.message,
          });
        } else if (
          error instanceof Prisma.PrismaClientKnownRequestError
          && error.code === 'P2002'
        ) {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '登录名或邮箱与现有账号冲突',
          });
        } else {
          results.failed.push({
            studentNumber: row.studentNumber,
            reason: '开通账号失败',
          });
        }
      }
    }

    return NextResponse.json({
      success: results.success,
      failed: results.failed,
      provisionedCredentials: results.provisionedCredentials,
      school: {
        id: school.id,
        name: school.name,
        prefix: school.prefix,
        authTrack: school.authTrack,
      },
      summary: {
        total: parsedRows.length,
        successCount: results.success.length,
        failedCount: results.failed.length,
        provisionedCount: results.provisionedCredentials.length,
      },
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error importing students:', error);
    return NextResponse.json({ error: '导入失败' }, { status: 500 });
  }
}
