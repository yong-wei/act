import 'dotenv/config';

import { randomBytes, randomUUID } from 'node:crypto';
import { AuthTrack, UserRole } from '@prisma/client';
import { expect, test, type BrowserContext } from '@playwright/test';
import { encode } from 'next-auth/jwt';

import { createPrismaClient } from '../src/lib/prisma-client';
import { openClassEnrollmentWindow } from '../src/lib/class-enrollment-window';
import { ILAB_GRANT_COOKIE_NAME, sealIlabGrant } from '../src/features/ilab/grant-cookie';
import {
  ACCOUNT_SOURCE_ILAB,
  ACCOUNT_SOURCE_PLATFORM,
  ensureIlabPlatformUser,
  IlabPairingConflictError,
} from '../src/features/ilab/adapters/ilab-account-service';

const prisma = createPrismaClient();
const runId = `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
const schoolPrefix = `il${runId.slice(-5)}`;
const authSecret = process.env.NEXTAUTH_SECRET
  ?? process.env.AUTH_SECRET
  ?? 'playwright-local-auth-secret-at-least-32-bytes';

const state = {
  schoolId: '',
  teacherAId: `e2e-ilab-ta-${runId}`,
  teacherBId: `e2e-ilab-tb-${runId}`,
  classAId: `e2e-ilab-clsa-${runId}`,
  classBId: `e2e-ilab-clsb-${runId}`,
  classACode: `IA${runId.slice(-4).toUpperCase()}`,
  classBCode: `IB${runId.slice(-4).toUpperCase()}`,
  matchedUserId: `e2e-ilab-matched-${runId}`,
  independentUserId: '',
  reportClientRef: randomUUID(),
};

async function injectTeacherSession(context: BrowserContext, teacherId: string) {
  const token = await encode({
    secret: authSecret,
    token: {
      id: teacherId,
      email: `${teacherId}@example.test`,
      name: teacherId,
      role: 'TEACHER',
      authTrack: 'LOCAL_CREDENTIALS',
      schoolId: state.schoolId,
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

async function injectIlabGrantCookie(
  context: BrowserContext,
  input: { appId: string; username: string; displayName: string; userId: string },
) {
  const previousSecret = process.env.NEXTAUTH_SECRET;
  process.env.NEXTAUTH_SECRET = authSecret;
  try {
    const sealed = sealIlabGrant({
      v: 1,
      appId: input.appId,
      username: input.username,
      displayName: input.displayName,
      accessToken: `tok-${input.username}`,
      issuedAtMs: Date.now(),
      upstreamCreatedAtMs: Date.now() - 1000,
      expiresAtMs: Date.now() + 3_600_000,
      bypass: false,
      userId: input.userId,
    });
    await context.addCookies([{
      name: ILAB_GRANT_COOKIE_NAME,
      value: sealed,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure: false,
      expires: Math.floor(Date.now() / 1000) + 3600,
    }]);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.NEXTAUTH_SECRET;
    } else {
      process.env.NEXTAUTH_SECRET = previousSecret;
    }
  }
}

test.describe('iLab-X pairing detection, platform unification & teacher report isolation (AC7)', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });

  test.beforeAll(async () => {
    const school = await prisma.school.create({
      data: {
        code: `ilab-school-${runId}`,
        name: `实验空间配对学院-${runId}`,
        prefix: schoolPrefix,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        isInternal: false,
        isActive: true,
      },
    });
    state.schoolId = school.id;

    await prisma.user.createMany({
      data: [
        {
          id: state.teacherAId,
          name: '实验教师A',
          role: UserRole.TEACHER,
          schoolId: state.schoolId,
          loginName: `${schoolPrefix}ta`,
          employeeNumber: 'ta',
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
        {
          id: state.teacherBId,
          name: '实验教师B',
          role: UserRole.TEACHER,
          schoolId: state.schoolId,
          loginName: `${schoolPrefix}tb`,
          employeeNumber: 'tb',
          authTrack: AuthTrack.LOCAL_CREDENTIALS,
        },
      ],
    });

    await prisma.class.createMany({
      data: [
        {
          id: state.classAId,
          name: '实验班级A',
          code: state.classACode,
          teacherId: state.teacherAId,
          schoolId: state.schoolId,
        },
        {
          id: state.classBId,
          name: '实验班级B',
          code: state.classBCode,
          teacherId: state.teacherBId,
          schoolId: state.schoolId,
        },
      ],
    });

    await prisma.user.create({
      data: {
        id: state.matchedUserId,
        name: '林海航',
        role: UserRole.STUDENT,
        schoolId: state.schoolId,
        loginName: `${schoolPrefix}20246601`,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        accountSource: ACCOUNT_SOURCE_PLATFORM,
        passwordHash: 'existing-platform-hash',
        profile: {
          create: {
            studentNumber: '20246601',
          },
        },
      },
    });

    await prisma.$transaction((tx) =>
      openClassEnrollmentWindow(tx, {
        classData: {
          id: state.classAId,
          name: '实验班级A',
          teacherId: state.teacherAId,
          schoolId: state.schoolId,
        },
        studentUserId: state.matchedUserId,
      }),
    );
  });

  test.afterAll(async () => {
    const userIds = [
      state.teacherAId,
      state.teacherBId,
      state.matchedUserId,
      state.independentUserId,
    ].filter(Boolean);

    await prisma.virtualSimulationReport.deleteMany({
      where: { userId: { in: userIds } },
    }).catch(() => undefined);
    await prisma.ilabIdentityLink.deleteMany({
      where: { userId: { in: userIds } },
    }).catch(() => undefined);
    await prisma.studentClassWindowSnapshot.deleteMany({
      where: { classId: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.classEnrollmentWindow.deleteMany({
      where: { classId: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.class.deleteMany({
      where: { id: { in: [state.classAId, state.classBId] } },
    }).catch(() => undefined);
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    }).catch(() => undefined);
    if (state.schoolId) {
      await prisma.school.deleteMany({ where: { id: state.schoolId } }).catch(() => undefined);
    }
    await prisma.$disconnect();
  });

  test('pairs matched (school + name + studentNumber) iLab visit to existing account without duplicate creation', async ({ browser, baseURL }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3200';
    const ilabUsername = `ilab_match_${runId}`;

    const paired = await ensureIlabPlatformUser({
      appId: 'e2e-ilab-app',
      fromTicket: true,
      token: {
        accessToken: `tok-${runId}`,
        username: ilabUsername,
        displayName: '林海航',
        expiresAtMs: Date.now() + 3_600_000,
        bypass: false,
        profileClaims: {
          username: ilabUsername,
          displayName: '林海航',
          school: `实验空间配对学院-${runId}`,
          studentNumber: '20246601',
          rawAttributes: {},
        },
      },
    });

    expect(paired.created).toBe(false);
    expect(paired.pairingMethod).toBe('school-name-student-match');
    expect(paired.user.id).toBe(state.matchedUserId);
    expect(paired.user.accountSource).toBe(ACCOUNT_SOURCE_PLATFORM);
    expect(paired.user.loginName).toBe(`${schoolPrefix}20246601`);

    // Conflicting second ilab username fails closed without duplicate user
    await expect(
      ensureIlabPlatformUser({
        appId: 'e2e-ilab-app',
        fromTicket: true,
        token: {
          accessToken: `tok-conflict-${runId}`,
          username: `ilab_conflict_${runId}`,
          displayName: '林海航',
          expiresAtMs: Date.now() + 3_600_000,
          bypass: false,
          profileClaims: {
            username: `ilab_conflict_${runId}`,
            displayName: '林海航',
            school: `实验空间配对学院-${runId}`,
            studentNumber: '20246601',
            rawAttributes: {},
          },
        },
      }),
    ).rejects.toBeInstanceOf(IlabPairingConflictError);

    // Browser session sync via GET /api/ilab/grant authenticates unified user on /profile
    const pairedCtx = await browser.newContext();
    await injectIlabGrantCookie(pairedCtx, {
      appId: 'e2e-ilab-app',
      username: ilabUsername,
      displayName: '林海航',
      userId: state.matchedUserId,
    });
    const grantRes = await pairedCtx.request.get(`${resolvedBaseUrl}/api/ilab/grant`);
    expect(grantRes.status()).toBe(200);
    const grantJson = (await grantRes.json()) as { connected: boolean; userId: string };
    expect(grantJson.connected).toBe(true);
    expect(grantJson.userId).toBe(state.matchedUserId);

    const page = await pairedCtx.newPage();
    await page.goto(`${resolvedBaseUrl}/profile`);
    await expect(page.getByRole('heading', { name: '林海航' })).toBeVisible();
    await pairedCtx.close();
  });

  test('keeps unmatched iLab visitor independent, hides unassigned reports from unrelated teachers, and integrates upon class join', async ({ browser, baseURL }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3200';
    const indUsername = `ilab_ind_${runId}`;

    const independent = await ensureIlabPlatformUser({
      appId: 'e2e-ilab-app',
      fromTicket: true,
      token: {
        accessToken: `tok-ind-${runId}`,
        username: indUsername,
        displayName: '陈独立',
        expiresAtMs: Date.now() + 3_600_000,
        bypass: false,
        profileClaims: {
          username: indUsername,
          displayName: '陈独立',
          school: `未入驻高校-${runId}`,
          studentNumber: '20248888',
          rawAttributes: {},
        },
      },
    });

    expect(independent.created).toBe(true);
    expect(independent.pairingMethod).toBe('independent-created');
    expect(independent.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);
    state.independentUserId = independent.user.id;

    // Seed an unassigned iLab VirtualSimulationReport while independent student is not in any class
    await prisma.virtualSimulationReport.create({
      data: {
        userId: state.independentUserId,
        clientRef: state.reportClientRef,
        experimentKey: 'cruise-control',
        classId: null,
        title: '未入班实验报告',
        score: 86,
        maxScore: 100,
        reportHtml: '<p>Independent iLab Report</p>',
        stepScores: {},
        createdAt: new Date(Date.now() - 5_000),
      },
    });

    // Neither Teacher A nor Teacher B can see unassigned iLab student's report
    const teacherACtx = await browser.newContext();
    await injectTeacherSession(teacherACtx, state.teacherAId);
    const reportsARes1 = await teacherACtx.request.get(`${resolvedBaseUrl}/api/teacher/experiment-reports`);
    expect(reportsARes1.status()).toBe(200);
    const reportsAJson1 = (await reportsARes1.json()) as { reports: Array<{ clientRef?: string }> };
    expect(reportsAJson1.reports.some((r) => r.clientRef === state.reportClientRef)).toBe(false);

    const teacherBCtx = await browser.newContext();
    await injectTeacherSession(teacherBCtx, state.teacherBId);
    const reportsBRes1 = await teacherBCtx.request.get(`${resolvedBaseUrl}/api/teacher/experiment-reports`);
    expect(reportsBRes1.status()).toBe(200);
    const reportsBJson1 = (await reportsBRes1.json()) as { reports: Array<{ clientRef?: string }> };
    expect(reportsBJson1.reports.some((r) => r.clientRef === state.reportClientRef)).toBe(false);

    // Independent iLab student signs in via /api/ilab/grant, uses platform routes, and joins Class B
    const indCtx = await browser.newContext();
    await injectIlabGrantCookie(indCtx, {
      appId: 'e2e-ilab-app',
      username: indUsername,
      displayName: '陈独立',
      userId: state.independentUserId,
    });
    const indGrantRes = await indCtx.request.get(`${resolvedBaseUrl}/api/ilab/grant`);
    expect(indGrantRes.status()).toBe(200);

    const page = await indCtx.newPage();
    await page.goto(`${resolvedBaseUrl}/learning-path`);
    await expect(page).toHaveURL(/\/learning-path/);

    // Join Class B via 6-char join code
    const joinRes = await indCtx.request.post(`${resolvedBaseUrl}/api/classes/join`, {
      data: { code: state.classBCode },
    });
    expect(joinRes.status()).toBe(200);
    await indCtx.close();

    // Update report timestamp to post-join (or create post-join report) and verify Teacher B sees it while Teacher A does not
    const postJoinClientRef = randomUUID();
    await prisma.virtualSimulationReport.create({
      data: {
        userId: state.independentUserId,
        clientRef: postJoinClientRef,
        experimentKey: 'cruise-control',
        classId: state.classBId,
        title: '入班后实验报告',
        score: 91,
        maxScore: 100,
        reportHtml: '<p>Joined Class B iLab Report</p>',
        stepScores: {},
        createdAt: new Date(Date.now() + 1_000),
      },
    });

    const reportsBRes2 = await teacherBCtx.request.get(`${resolvedBaseUrl}/api/teacher/experiment-reports`);
    expect(reportsBRes2.status()).toBe(200);
    const reportsBJson2 = (await reportsBRes2.json()) as { reports: Array<{ clientRef?: string }> };
    expect(reportsBJson2.reports.some((r) => r.clientRef === postJoinClientRef)).toBe(true);

    const reportsARes2 = await teacherACtx.request.get(`${resolvedBaseUrl}/api/teacher/experiment-reports`);
    expect(reportsARes2.status()).toBe(200);
    const reportsAJson2 = (await reportsARes2.json()) as { reports: Array<{ clientRef?: string }> };
    expect(reportsAJson2.reports.some((r) => r.clientRef === postJoinClientRef)).toBe(false);

    await teacherACtx.close();
    await teacherBCtx.close();
  });
});
