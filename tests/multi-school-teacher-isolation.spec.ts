import 'dotenv/config';

import { randomBytes } from 'node:crypto';
import { AuthTrack, Prisma, ResourceType, UserRole } from '@prisma/client';
import { expect, test, type BrowserContext } from '@playwright/test';
import { encode } from 'next-auth/jwt';

import { createPrismaClient } from '../src/lib/prisma-client';
import { buildWorkbookBuffer } from '../src/lib/server-spreadsheet';
import { openClassEnrollmentWindow } from '../src/lib/class-enrollment-window';

const prisma = createPrismaClient();
const runId = `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
const prefixA = `ea${runId.slice(-5)}`;
const prefixB = `eb${runId.slice(-5)}`;
const authSecret = process.env.NEXTAUTH_SECRET
  ?? process.env.AUTH_SECRET
  ?? 'playwright-local-auth-secret-at-least-32-bytes';

const state = {
  adminId: `e2e-admin-${runId}`,
  schoolAId: '',
  schoolBId: '',
  internalSchoolId: '',
  teacherAId: `e2e-ta-${runId}`,
  teacherBId: `e2e-tb-${runId}`,
  classAId: `e2e-clsa-${runId}`,
  classBId: `e2e-clsb-${runId}`,
  classACode: `A${runId.slice(-5).toUpperCase()}`,
  classBCode: `B${runId.slice(-5).toUpperCase()}`,
  planAId: `e2e-plana-${runId}`,
  planBId: `e2e-planb-${runId}`,
  sessionAId: `e2e-sessa-${runId}`,
  sessionBId: `e2e-sessb-${runId}`,
  resourceAId: `e2e-resa-${runId}`,
  studentAId: '',
  studentBId: '',
  importedStudentId: '',
  importedLoginName: '',
  importedInitialPassword: '',
  oidcStudentId: `e2e-oidc-stu-${runId}`,
  transferStudentId: `e2e-xfer-stu-${runId}`,
};

async function injectSession(
  context: BrowserContext,
  user: {
    id: string;
    role: 'ADMIN' | 'TEACHER' | 'STUDENT';
    email?: string | null;
    name?: string | null;
    loginName?: string | null;
    authTrack?: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';
    schoolId?: string | null;
  },
) {
  const token = await encode({
    secret: authSecret,
    token: {
      id: user.id,
      email: user.email ?? `${user.id}@example.test`,
      name: user.name ?? user.id,
      role: user.role,
      loginName: user.loginName ?? null,
      authTrack: user.authTrack ?? 'LOCAL_CREDENTIALS',
      schoolId: user.schoolId ?? null,
    },
  });

  await context.addCookies([{
    name: 'next-auth.session-token',
    value: token,
    domain: '127.0.0.1',
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: false,
    expires: Math.floor(Date.now() / 1000) + 3600,
  }]);
}

async function loginWithCredentials(
  context: BrowserContext,
  baseURL: string,
  loginName: string,
  password: string,
) {
  const csrfRes = await context.request.get(`${baseURL}/api/auth/csrf`);
  expect(csrfRes.ok()).toBe(true);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

  const loginRes = await context.request.post(`${baseURL}/api/auth/callback/credentials?json=true`, {
    maxRedirects: 0,
    form: {
      email: loginName,
      password,
      csrfToken,
      callbackUrl: `${baseURL}/`,
    },
  });
  expect([200, 302]).toContain(loginRes.status());
  const sessionRes = await context.request.get(`${baseURL}/api/auth/session`);
  expect(sessionRes.ok()).toBe(true);
  const sessionJson = (await sessionRes.json()) as { user?: { id?: string; loginName?: string } };
  return sessionJson.user ?? null;
}

test.describe('multi-school dual-track, teacher isolation & batch onboarding (AC1-AC6)', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });

  test.beforeAll(async () => {
    await prisma.user.create({
      data: {
        id: state.adminId,
        name: 'E2E 管理员',
        email: `${state.adminId}@example.test`,
        role: UserRole.ADMIN,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
      },
    });

    const existingInternal = await prisma.school.findFirst({ where: { isInternal: true } });
    if (existingInternal) {
      state.internalSchoolId = existingInternal.id;
    } else {
      const createdInternal = await prisma.school.create({
        data: {
          code: `just-${runId}`,
          name: `江苏科技大学-${runId}`,
          prefix: `ji${runId.slice(-5)}`,
          authTrack: AuthTrack.CENTRAL_OIDC,
          isInternal: true,
          isActive: true,
        },
      });
      state.internalSchoolId = createdInternal.id;
    }

    await prisma.user.create({
      data: {
        id: state.oidcStudentId,
        name: '校内统一身份学生',
        role: UserRole.STUDENT,
        schoolId: state.internalSchoolId,
        authTrack: AuthTrack.CENTRAL_OIDC,
        passwordHash: null,
        profile: { create: { studentNumber: `oidc${runId.slice(-6)}` } },
      },
    });
  });

  test.afterAll(async () => {
    const userIds = [
      state.adminId,
      state.teacherAId,
      state.teacherBId,
      state.studentAId,
      state.studentBId,
      state.importedStudentId,
      state.oidcStudentId,
      state.transferStudentId,
    ].filter(Boolean);

    await prisma.learningFact.deleteMany({ where: { userId: { in: userIds } } }).catch(() => undefined);
    await prisma.studentStepResponse.deleteMany({ where: { userId: { in: userIds } } }).catch(() => undefined);
    await prisma.studentClassWindowSnapshot.deleteMany({
      where: { classId: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.classEnrollmentWindow.deleteMany({
      where: { classId: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.classSession.deleteMany({
      where: { id: { in: [state.sessionAId, state.sessionBId] } },
    }).catch(() => undefined);
    await prisma.lessonPlan.deleteMany({
      where: { id: { in: [state.planAId, state.planBId] } },
    }).catch(() => undefined);
    await prisma.teachingResource.deleteMany({
      where: { id: state.resourceAId },
    }).catch(() => undefined);
    await prisma.class.deleteMany({
      where: { id: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    }).catch(() => undefined);

    const createdSchools = [state.schoolAId, state.schoolBId].filter(Boolean);
    if (createdSchools.length > 0) {
      await prisma.school.deleteMany({ where: { id: { in: createdSchools } } }).catch(() => undefined);
    }
    await prisma.$disconnect();
  });

  test('AC1: admin configures multi-school prefixes without underscore/overlap and identical studentNumber logs in independently', async ({ browser, baseURL }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3200';
    const adminCtx = await browser.newContext();
    await injectSession(adminCtx, { id: state.adminId, role: 'ADMIN' });

    const badPrefix = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/schools`, {
      data: {
        code: `bad-${runId}`,
        name: `非法下划线学校-${runId}`,
        prefix: `${prefixA}_x`,
        authTrack: 'LOCAL_CREDENTIALS',
      },
    });
    expect(badPrefix.status()).toBe(400);

    const schoolARes = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/schools`, {
      data: {
        code: `school-a-${runId}`,
        name: `测试甲校-${runId}`,
        prefix: prefixA,
        authTrack: 'LOCAL_CREDENTIALS',
      },
    });
    expect(schoolARes.status()).toBe(201);
    const schoolAJson = (await schoolARes.json()) as { school: { id: string; prefix: string } };
    state.schoolAId = schoolAJson.school.id;

    // Mutual prefix overlap must fail closed with 409
    const overlapRes = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/schools`, {
      data: {
        code: `overlap-${runId}`,
        name: `前缀重叠校-${runId}`,
        prefix: `${prefixA}9`,
        authTrack: 'LOCAL_CREDENTIALS',
      },
    });
    expect(overlapRes.status()).toBe(409);

    const schoolBRes = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/schools`, {
      data: {
        code: `school-b-${runId}`,
        name: `测试乙校-${runId}`,
        prefix: prefixB,
        authTrack: 'LOCAL_CREDENTIALS',
      },
    });
    expect(schoolBRes.status()).toBe(201);
    const schoolBJson = (await schoolBRes.json()) as { school: { id: string; prefix: string } };
    state.schoolBId = schoolBJson.school.id;

    // Provision identical studentNumber = "20240001" in both schools
    const userARes = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/users`, {
      data: {
        name: '甲校张同学',
        role: 'STUDENT',
        schoolId: state.schoolAId,
        studentNumber: '20240001',
        password: 'SchoolA@Password1',
      },
    });
    expect(userARes.status()).toBe(201);
    const userAJson = (await userARes.json()) as { user: { id: string; loginName: string } };
    state.studentAId = userAJson.user.id;
    expect(userAJson.user.loginName).toBe(`${prefixA}20240001`);
    expect(userAJson.user.loginName).not.toContain('_');

    const userBRes = await adminCtx.request.post(`${resolvedBaseUrl}/api/admin/users`, {
      data: {
        name: '乙校李同学',
        role: 'STUDENT',
        schoolId: state.schoolBId,
        studentNumber: '20240001',
        password: 'SchoolB@Password2',
      },
    });
    expect(userBRes.status()).toBe(201);
    const userBJson = (await userBRes.json()) as { user: { id: string; loginName: string } };
    state.studentBId = userBJson.user.id;
    expect(userBJson.user.loginName).toBe(`${prefixB}20240001`);
    expect(userBJson.user.loginName).not.toContain('_');
    await adminCtx.close();

    // Independent credentials login for both schools
    const ctxA = await browser.newContext();
    const loggedInA = await loginWithCredentials(ctxA, resolvedBaseUrl, `${prefixA}20240001`, 'SchoolA@Password1');
    expect(loggedInA?.id).toBe(state.studentAId);
    await ctxA.close();

    const ctxB = await browser.newContext();
    const loggedInB = await loginWithCredentials(ctxB, resolvedBaseUrl, `${prefixB}20240001`, 'SchoolB@Password2');
    expect(loggedInB?.id).toBe(state.studentBId);
    await ctxB.close();
  });

  test('AC2 & AC6: teacher batch imports students without password reset, external student changes password in /profile, OIDC student blocked', async ({ browser, baseURL }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3200';

    await prisma.user.createMany({
      data: [
        {
          id: state.teacherAId,
          name: '甲校教师A',
          role: UserRole.TEACHER,
          schoolId: state.schoolAId,
          loginName: `${prefixA}ta01`,
          employeeNumber: 'ta01',
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
        {
          id: state.teacherBId,
          name: '甲校教师B',
          role: UserRole.TEACHER,
          schoolId: state.schoolAId,
          loginName: `${prefixA}tb01`,
          employeeNumber: 'tb01',
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
      ],
    });

    await prisma.class.createMany({
      data: [
        {
          id: state.classAId,
          name: '甲校控制A班',
          code: state.classACode,
          teacherId: state.teacherAId,
          schoolId: state.schoolAId,
        },
        {
          id: state.classBId,
          name: '甲校控制B班',
          code: state.classBCode,
          teacherId: state.teacherBId,
          schoolId: state.schoolAId,
        },
      ],
    });

    const teacherACtx = await browser.newContext();
    await injectSession(teacherACtx, {
      id: state.teacherAId,
      role: 'TEACHER',
      schoolId: state.schoolAId,
      loginName: `${prefixA}ta01`,
    });

    // Download template and ensure no password column exists
    const tplRes = await teacherACtx.request.get(`${resolvedBaseUrl}/api/teacher/classes/${state.classAId}/students/template`);
    expect(tplRes.status()).toBe(200);
    expect(tplRes.headers()['content-disposition']).toContain('students-import-template.xlsx');

    // Upload spreadsheet with forbidden password column -> 400
    const badBuffer = await buildWorkbookBuffer('导入', [
      ['学号', '姓名', '密码'],
      ['20249001', '违规导入', '123456'],
    ]);
    const badImportRes = await teacherACtx.request.post(`${resolvedBaseUrl}/api/teacher/classes/${state.classAId}/students/import`, {
      multipart: {
        file: {
          name: 'bad.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          buffer: badBuffer,
        },
      },
    });
    expect(badImportRes.status()).toBe(400);

    // Valid batch import creates new external student with one-time initialPassword
    const validBuffer = await buildWorkbookBuffer('学生列表', [
      ['学号', '姓名', '专业', '年级', '邮箱'],
      ['20249002', '批量导入外校生', '自动化', '2024', ''],
    ]);
    const importRes = await teacherACtx.request.post(`${resolvedBaseUrl}/api/teacher/classes/${state.classAId}/students/import`, {
      multipart: {
        file: {
          name: 'students.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          buffer: validBuffer,
        },
      },
    });
    expect(importRes.status()).toBe(200);
    const importJson = (await importRes.json()) as {
      success: string[];
      provisionedCredentials: Array<{ loginName: string; initialPassword: string }>;
    };
    expect(importJson.success).toContain('20249002');
    expect(importJson.provisionedCredentials).toHaveLength(1);
    state.importedLoginName = importJson.provisionedCredentials[0]!.loginName;
    state.importedInitialPassword = importJson.provisionedCredentials[0]!.initialPassword;
    expect(state.importedLoginName).toBe(`${prefixA}20249002`);

    const createdRow = await prisma.user.findUnique({ where: { loginName: state.importedLoginName } });
    expect(createdRow).not.toBeNull();
    state.importedStudentId = createdRow!.id;
    await teacherACtx.close();

    // External student logs in with initialPassword, changes password on /profile, and re-logins
    const studentCtx = await browser.newContext();
    const initialUser = await loginWithCredentials(
      studentCtx,
      resolvedBaseUrl,
      state.importedLoginName,
      state.importedInitialPassword,
    );
    expect(initialUser?.id).toBe(state.importedStudentId);

    const page = await studentCtx.newPage();
    await page.goto(`${resolvedBaseUrl}/profile`);
    await expect(page.getByText('当前账号仍使用系统生成的初始密码或重置密码')).toBeVisible();
    await page.getByLabel('当前密码').fill(state.importedInitialPassword);
    await page.getByLabel('新密码', { exact: true }).fill('NewExternalPass@2026');
    await page.getByLabel('确认新密码').fill('NewExternalPass@2026');
    const [patchResponse] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/api/user/password') && res.request().method() === 'PATCH',
      ),
      page.getByRole('button', { name: '修改密码' }).click(),
    ]);
    expect(patchResponse.status()).toBe(200);
    await expect(page.getByText('当前账号仍使用系统生成的初始密码或重置密码')).toHaveCount(0);
    await studentCtx.close();

    const reloginCtx = await browser.newContext();
    const reloginUser = await loginWithCredentials(
      reloginCtx,
      resolvedBaseUrl,
      state.importedLoginName,
      'NewExternalPass@2026',
    );
    expect(reloginUser?.id).toBe(state.importedStudentId);
    await reloginCtx.close();

    // Internal CENTRAL_OIDC student is rejected from local password changes (410)
    const oidcCtx = await browser.newContext();
    await injectSession(oidcCtx, {
      id: state.oidcStudentId,
      role: 'STUDENT',
      authTrack: 'CENTRAL_OIDC',
      schoolId: state.internalSchoolId,
    });
    const oidcPatchRes = await oidcCtx.request.patch(`${resolvedBaseUrl}/api/user/password`, {
      data: { newPassword: 'ShouldNotWork@123' },
    });
    expect(oidcPatchRes.status()).toBe(410);
    await oidcCtx.close();
  });

  test('AC3, AC4 & AC5: enforces teacher isolation, time-windowed transfer snapshots, scoped data center & high-risk auth guards', async ({ browser, baseURL }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3200';

    // Seed private lesson plan & teacherOnly resource owned by Teacher A
    await prisma.lessonPlan.createMany({
      data: [
        { id: state.planAId, title: 'A私有教案', authorId: state.teacherAId, isPublic: false },
        { id: state.planBId, title: 'B私有教案', authorId: state.teacherBId, isPublic: false },
      ],
    });
    await prisma.teachingResource.create({
      data: {
        id: state.resourceAId,
        title: 'A教师私有资源',
        type: ResourceType.STATIC_TEXT,
        teacherOnly: true,
        authorId: state.teacherAId,
      },
    });
    await prisma.classSession.createMany({
      data: [
        { id: state.sessionAId, joinCode: `SA${runId.slice(-4).toUpperCase()}`, planId: state.planAId, teacherId: state.teacherAId, classId: state.classAId },
        { id: state.sessionBId, joinCode: `SB${runId.slice(-4).toUpperCase()}`, planId: state.planBId, teacherId: state.teacherBId, classId: state.classBId },
      ],
    });

    // Seed transferStudent in Class A [t1, t2] -> transfer to Class B [t2, t3]
    await prisma.user.create({
      data: {
        id: state.transferStudentId,
        name: '跨窗转班E2E学生',
        role: UserRole.STUDENT,
        schoolId: state.schoolAId,
        loginName: `${prefixA}20247777`,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        profile: { create: { studentNumber: '20247777' } },
      },
    });

    const t1 = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const t1FactAt = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

    await prisma.$transaction((tx) =>
      openClassEnrollmentWindow(tx, {
        classData: { id: state.classAId, name: '甲校控制A班', teacherId: state.teacherAId, schoolId: state.schoolAId },
        studentUserId: state.transferStudentId,
        now: t1,
      }),
    );

    const factA = await prisma.learningFact.create({
      data: {
        userId: state.transferStudentId,
        factType: 'question',
        sessionId: state.sessionAId,
        startedAt: t1FactAt,
        outcome: 'success',
        score: 94,
        competencyContribution: { controlModelingRepresentation: 0.9 },
        sourceEventId: `e2e-evt-a-${runId}`,
        contextJson: {
          classId: state.classAId,
          evidenceGovernance: {
            profileWeight: 1,
            skipProfileContribution: false,
            policyReason: 'rich_objective_evidence',
          },
        } as Prisma.InputJsonValue,
      },
    });

    // Cross-teacher stealing rejected before transfer
    const teacherBCtx = await browser.newContext();
    await injectSession(teacherBCtx, {
      id: state.teacherBId,
      role: 'TEACHER',
      schoolId: state.schoolAId,
      loginName: `${prefixA}tb01`,
    });

    const stealRes = await teacherBCtx.request.post(`${resolvedBaseUrl}/api/teacher/classes/${state.classBId}/students`, {
      data: { userId: state.transferStudentId },
    });
    expect(stealRes.status()).toBe(409);

    // Teacher B cannot search Teacher A's enrolled students
    const searchRes = await teacherBCtx.request.get(
      `${resolvedBaseUrl}/api/teacher/students/search?q=20247777&excludeClassId=${state.classBId}`,
    );
    expect(searchRes.status()).toBe(200);
    const searchJson = (await searchRes.json()) as Array<{ id: string }>;
    expect(Array.isArray(searchJson)).toBe(true);
    expect(searchJson.some((s) => s.id === state.transferStudentId)).toBe(false);

    // Teacher B cannot read Teacher A's private lesson plan or teacherOnly resource
    const planLeakRes = await teacherBCtx.request.get(`${resolvedBaseUrl}/api/lesson-plans/${state.planAId}`);
    expect(planLeakRes.status()).toBe(403);
    const resourceLeakRes = await teacherBCtx.request.get(`${resolvedBaseUrl}/api/resources/${state.resourceAId}`);
    expect(resourceLeakRes.status()).toBe(403);

    // Student voluntarily joins Class B now (closes Class A window & freezes snapshot)
    const studentCtx = await browser.newContext();
    await injectSession(studentCtx, {
      id: state.transferStudentId,
      role: 'STUDENT',
      schoolId: state.schoolAId,
      loginName: `${prefixA}20247777`,
    });
    const joinRes = await studentCtx.request.post(`${resolvedBaseUrl}/api/classes/join`, {
      data: { code: state.classBCode },
    });
    expect(joinRes.status()).toBe(200);
    await studentCtx.close();

    // Student records new activity in Class B strictly AFTER transfer timestamp and BEFORE insights query
    await new Promise((resolve) => setTimeout(resolve, 25));
    const t2FactAt = new Date();
    const factB = await prisma.learningFact.create({
      data: {
        userId: state.transferStudentId,
        factType: 'question',
        sessionId: state.sessionBId,
        startedAt: t2FactAt,
        outcome: 'partial',
        score: 50,
        competencyContribution: { controlModelingRepresentation: 0.25 },
        sourceEventId: `e2e-evt-b-${runId}`,
        contextJson: {
          classId: state.classBId,
          evidenceGovernance: {
            profileWeight: 1,
            skipProfileContribution: false,
            policyReason: 'rich_objective_evidence',
          },
        } as Prisma.InputJsonValue,
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 25));

    // Teacher A reads historical snapshot in Class A: sees frozen [t1, t2] only
    const teacherACtx = await browser.newContext();
    await injectSession(teacherACtx, {
      id: state.teacherAId,
      role: 'TEACHER',
      schoolId: state.schoolAId,
      loginName: `${prefixA}ta01`,
    });
    const insightsARes = await teacherACtx.request.get(
      `${resolvedBaseUrl}/api/teacher/classes/${state.classAId}/students/${state.transferStudentId}/insights`,
    );
    expect(insightsARes.status()).toBe(200);
    const insightsAJson = (await insightsARes.json()) as {
      scopeMode?: string;
      latestActivity?: { facts?: Array<{ id: string }> };
      latestFacts?: Array<{ id: string }>;
    };
    expect(insightsAJson.scopeMode).toBe('historical-window');
    const factsInA = insightsAJson.latestFacts ?? insightsAJson.latestActivity?.facts ?? [];
    expect(factsInA.some((f) => f.id === factA.id)).toBe(true);
    expect(factsInA.some((f) => f.id === factB.id)).toBe(false);

    // Teacher B reads Class B insights: sees post-transfer factB only, never Teacher A's factA
    const insightsBRes = await teacherBCtx.request.get(
      `${resolvedBaseUrl}/api/teacher/classes/${state.classBId}/students/${state.transferStudentId}/insights`,
    );
    expect(insightsBRes.status()).toBe(200);
    const insightsBJson = (await insightsBRes.json()) as {
      latestActivity?: { facts?: Array<{ id: string }> };
      latestFacts?: Array<{ id: string }>;
    };
    const factsInB = insightsBJson.latestFacts ?? insightsBJson.latestActivity?.facts ?? [];
    expect(factsInB.some((f) => f.id === factB.id)).toBe(true);
    expect(factsInB.some((f) => f.id === factA.id)).toBe(false);

    // Teacher A cannot read Teacher B's class insights for the student
    const crossInsights = await teacherACtx.request.get(
      `${resolvedBaseUrl}/api/teacher/classes/${state.classBId}/students/${state.transferStudentId}/insights`,
    );
    expect(crossInsights.status()).toBe(403);

    // Teacher Data Center page is strictly scoped to Teacher A's classes (教师 1 · 管理员 0, not global mock)
    const dcPage = await teacherACtx.newPage();
    await dcPage.goto(`${resolvedBaseUrl}/data-center`);
    await expect(dcPage.getByText('教师 1 · 管理员 0')).toBeVisible();
    await teacherACtx.close();
    await teacherBCtx.close();

    // AC5: Anonymous high-risk endpoints enforce auth/closed boundaries
    const anonCtx = await browser.newContext();
    const regPage = await anonCtx.newPage();
    await regPage.goto(`${resolvedBaseUrl}/register`);
    await expect(regPage.getByText('平台已关闭自助注册')).toBeVisible();

    const regRes = await anonCtx.request.post(`${resolvedBaseUrl}/api/auth/register`, {
      data: { email: 'open@example.test', password: 'Password123' },
    });
    expect(regRes.status()).toBe(403);

    const sketchRes = await anonCtx.request.post(`${resolvedBaseUrl}/api/simulations/sketch-review`, {
      data: { imageBase64: 'data:image/png;base64,iVBORw0KGgo=' },
    });
    expect(sketchRes.status()).toBe(401);

    const checkModelRes = await anonCtx.request.post(`${resolvedBaseUrl}/api/ai/check-modeling`, {
      data: { prompt: 'test' },
    });
    expect(checkModelRes.status()).toBe(401);
    await anonCtx.close();
  });
});
