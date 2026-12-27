import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthTrack, UserRole } from '@prisma/client';
import { readSheet } from 'read-excel-file/universal';
import writeXlsxFile from 'write-excel-file/node';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  rethrowIfNextDynamicError: vi.fn(),
  requestCumulativeLearnerReconciliation: vi.fn(),
  initializeUserProgress: vi.fn(),
  openClassEnrollmentWindow: vi.fn(),
  hash: vi.fn(),
  prisma: {
    class: {
      findFirst: vi.fn(),
    },
    school: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    studentProfile: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/lib/nextjs-dynamic-error', () => ({
  rethrowIfNextDynamicError: mocks.rethrowIfNextDynamicError,
}));

vi.mock('@/lib/data-governance/cumulative-snapshot-jobs', () => ({
  requestCumulativeLearnerReconciliation: mocks.requestCumulativeLearnerReconciliation,
}));

vi.mock('@/lib/user-sync', () => ({
  initializeUserProgress: mocks.initializeUserProgress,
}));

vi.mock('@/lib/class-enrollment-window', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/class-enrollment-window')>();
  return {
    ...actual,
    openClassEnrollmentWindow: mocks.openClassEnrollmentWindow,
  };
});

vi.mock('bcryptjs', () => ({
  hash: mocks.hash,
}));

import { GET as getTemplate } from '../../template/route';
import { POST } from '../route';

type WorkbookCell = string | number | null;

async function buildWorkbookFile(rows: Array<Array<WorkbookCell>>, name = 'students.xlsx') {
  const buffer = await writeXlsxFile(rows, { sheet: '学生名单' }).toBuffer();
  return new File([buffer], name, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function buildImportRequest(file: File) {
  const formData = new FormData();
  formData.set('file', file);
  return new Request('http://localhost/api/teacher/classes/class-1/students/import', {
    method: 'POST',
    body: formData,
  });
}

const routeContext = { params: Promise.resolve({ classId: 'class-1' }) };

const externalSchool = {
  id: 'school-hd',
  code: 'hd',
  name: '海大合作学院',
  prefix: 'hd',
  authTrack: AuthTrack.LOCAL_CREDENTIALS,
  isInternal: false,
  isActive: true,
};

const internalSchool = {
  id: 'school-just',
  code: 'just',
  name: '江苏科技大学',
  prefix: 'just',
  authTrack: AuthTrack.CENTRAL_OIDC,
  isInternal: true,
  isActive: true,
};

describe('GET /api/teacher/classes/[classId]/students/template', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-1',
      name: '自动化2401',
    });
  });

  it('rejects unauthenticated or non-teacher callers', async () => {
    mocks.getServerSession.mockResolvedValueOnce(null);
    expect((await getTemplate(new Request('http://localhost'), routeContext)).status).toBe(401);

    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'stu-1', role: 'STUDENT' } });
    expect((await getTemplate(new Request('http://localhost'), routeContext)).status).toBe(403);
  });

  it('returns .xlsx template with expected columns and NO password column', async () => {
    const response = await getTemplate(new Request('http://localhost'), routeContext);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toContain('students-import-template.xlsx');

    const rows = await readSheet(await response.arrayBuffer());
    expect(rows[0]).toEqual(['学号', '姓名', '专业', '年级', '邮箱']);
    const joined = rows[0]?.map((cell) => String(cell)).join(',') ?? '';
    expect(joined).not.toMatch(/密码|password/i);
  });
});

describe('POST /api/teacher/classes/[classId]/students/import', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-1',
      name: '自动化2401',
      teacherId: 'teacher-1',
      schoolId: externalSchool.id,
      isActive: true,
      school: externalSchool,
      teacher: { school: externalSchool },
    });
    mocks.prisma.user.findFirst.mockResolvedValue(null);
    mocks.prisma.user.create.mockResolvedValue({ id: 'new-student-1' });
    mocks.prisma.studentProfile.update.mockResolvedValue({ id: 'profile-1' });
    mocks.openClassEnrollmentWindow.mockResolvedValue({
      status: 'opened',
      previousClassId: null,
      window: { id: 'win-1' },
    });
    mocks.initializeUserProgress.mockResolvedValue(null);
    mocks.requestCumulativeLearnerReconciliation.mockResolvedValue(1);
    mocks.hash.mockResolvedValue('hashed-init-pw');
    mocks.prisma.$transaction.mockImplementation(async (callback) => callback(mocks.prisma));
  });

  it('rejects any uploaded workbook containing a password column with 400', async () => {
    for (const headerName of ['密码', '初始密码', 'password', 'initialPassword']) {
      const file = await buildWorkbookFile([
        ['学号', '姓名', headerName],
        ['20240001', '张三', '123456'],
      ]);
      const response = await POST(buildImportRequest(file), routeContext);
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: '教师端导入不支持设置或修改学生密码',
      });
    }
    expect(mocks.prisma.user.create).not.toHaveBeenCalled();
  });

  it('enrolls an existing unassigned same-school student via openClassEnrollmentWindow', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce({
      id: 'student-1',
      name: '张三',
      role: UserRole.STUDENT,
      schoolId: externalSchool.id,
      loginName: 'hd20240001',
      profile: { id: 'profile-1', classId: null, studentNumber: '20240001' },
      studentEnrollmentWindows: [],
    });

    const file = await buildWorkbookFile([
      ['学号', '姓名', '专业', '年级'],
      ['20240001', '张三', '自动化', '2024'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      success: ['20240001'],
      failed: [],
      provisionedCredentials: [],
      summary: {
        total: 1,
        successCount: 1,
        failedCount: 0,
        provisionedCount: 0,
      },
    });
    expect(mocks.openClassEnrollmentWindow).toHaveBeenCalledWith(
      mocks.prisma,
      expect.objectContaining({
        classData: {
          id: 'class-1',
          name: '自动化2401',
          teacherId: 'teacher-1',
          schoolId: externalSchool.id,
        },
        studentUserId: 'student-1',
        allowCrossTeacherTransfer: false,
      }),
    );
    expect(mocks.requestCumulativeLearnerReconciliation).toHaveBeenCalledWith(
      mocks.prisma,
      {
        userId: 'student-1',
        classIds: ['class-1'],
        reason: 'class-membership:teacher-import',
      },
    );
  });

  it('rejects stealing a student currently ACTIVE in another teacher class', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce({
      id: 'student-other',
      name: '李四',
      role: UserRole.STUDENT,
      schoolId: externalSchool.id,
      loginName: 'hd20240002',
      profile: { id: 'profile-2', classId: 'class-other', studentNumber: '20240002' },
      studentEnrollmentWindows: [
        { id: 'win-other', classId: 'class-other', teacherId: 'teacher-2' },
      ],
    });

    const file = await buildWorkbookFile([
      ['学号', '姓名'],
      ['20240002', '李四'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toEqual([]);
    expect(payload.failed).toEqual([
      {
        studentNumber: '20240002',
        reason: '该学生已在其他教师班级中，禁止跨班拉取',
      },
    ]);
    expect(mocks.openClassEnrollmentWindow).not.toHaveBeenCalled();
  });

  it('rejects studentNumber containing underscore or invalid cross-school match', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce({
      id: 'student-cross-school',
      name: '外校生',
      role: UserRole.STUDENT,
      schoolId: 'school-other',
      loginName: 'hd20240003',
      profile: { id: 'profile-3', classId: null, studentNumber: '20240003' },
      studentEnrollmentWindows: [],
    });

    const file = await buildWorkbookFile([
      ['学号', '姓名'],
      ['2024_0001', '非法下划线'],
      ['20240003', '外校生'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toEqual([]);
    expect(payload.failed).toHaveLength(2);
    expect(payload.failed[0].reason).toContain('下划线');
    expect(payload.failed[1].reason).toBe('禁止跨校拉取学生');
  });

  it('provisions new LOCAL_CREDENTIALS external student with one-time random initial password', async () => {
    const file = await buildWorkbookFile([
      ['学号', '姓名', '专业', '年级', '邮箱'],
      ['20240088', '王五', '轮机工程', '2024', 'wangwu@example.com'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toEqual(['20240088']);
    expect(payload.failed).toEqual([]);
    expect(payload.provisionedCredentials).toHaveLength(1);
    const cred = payload.provisionedCredentials[0];
    expect(cred.loginName).toBe('hd20240088');
    expect(cred.name).toBe('王五');
    expect(cred.studentNumber).toBe('20240088');
    expect(cred.initialPassword).toMatch(/^[A-Za-z0-9]{10,12}$/);

    expect(mocks.hash).toHaveBeenCalledWith(cred.initialPassword, 10);
    expect(mocks.prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: '王五',
        role: UserRole.STUDENT,
        schoolId: externalSchool.id,
        loginName: 'hd20240088',
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        passwordHash: 'hashed-init-pw',
        mustChangePassword: true,
        profile: {
          create: expect.objectContaining({
            studentNumber: '20240088',
            major: '轮机工程',
            year: '2024',
          }),
        },
      }),
      select: { id: true },
    });
    expect(mocks.openClassEnrollmentWindow).toHaveBeenCalled();
  });

  it('provisions pre-bound CENTRAL_OIDC internal student without passwordHash or provisionedCredentials', async () => {
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-1',
      name: '自动化2401',
      teacherId: 'teacher-1',
      schoolId: internalSchool.id,
      isActive: true,
      school: internalSchool,
      teacher: { school: internalSchool },
    });

    const file = await buildWorkbookFile([
      ['学号', '姓名', '专业', '年级'],
      ['20240099', '赵六', '自动化', '2024'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toEqual(['20240099']);
    expect(payload.provisionedCredentials).toEqual([]);
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: '赵六',
        role: UserRole.STUDENT,
        schoolId: internalSchool.id,
        loginName: 'just20240099',
        authTrack: AuthTrack.CENTRAL_OIDC,
        passwordHash: null,
        mustChangePassword: false,
      }),
      select: { id: true },
    });
  });

  it('rolls back the imported row when its durable reconciliation request fails', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce({
      id: 'student-1',
      name: '张三',
      role: UserRole.STUDENT,
      schoolId: externalSchool.id,
      loginName: 'hd20240001',
      profile: { id: 'profile-1', classId: null, studentNumber: '20240001' },
      studentEnrollmentWindows: [],
    });
    mocks.requestCumulativeLearnerReconciliation.mockRejectedValueOnce(
      new Error('durable request unavailable'),
    );

    const file = await buildWorkbookFile([
      ['学号', '姓名'],
      ['20240001', '张三'],
    ]);

    const response = await POST(buildImportRequest(file), routeContext);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: [],
      failed: [{ studentNumber: '20240001', reason: '添加失败' }],
    });
  });

  it('rejects unsupported file extensions and malformed workbooks', async () => {
    const csvFile = new File(['studentNumber\n20240001'], 'students.csv', {
      type: 'text/csv',
    });
    expect((await POST(buildImportRequest(csvFile), routeContext)).status).toBe(400);

    const xlsFile = await buildWorkbookFile([['学号'], ['20240001']], 'students.xls');
    expect((await POST(buildImportRequest(xlsFile), routeContext)).status).toBe(400);

    const badFile = new File(['not a workbook'], 'students.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const badRes = await POST(buildImportRequest(badFile), routeContext);
    expect(badRes.status).toBe(400);
    await expect(badRes.json()).resolves.toEqual({
      error: 'Excel文件无法解析或格式不正确',
    });
  });
});
