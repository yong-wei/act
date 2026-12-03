import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decode } from 'next-auth/jwt';
import { NextResponse } from 'next/server';

const { state, mocks } = vi.hoisted(() => {
  const hoistedState = {
    users: new Map<string, Record<string, unknown>>(),
    profiles: new Map<string, Record<string, unknown>>(),
    accounts: new Map<string, Record<string, unknown>>(),
    ilabRuns: new Map<string, Record<string, unknown>>(),
    reports: new Map<string, Record<string, unknown>>(),
    attempts: new Array<Record<string, unknown>>(),
    seqCounter: 0,
  };

  function nextId(prefix: string): string {
    hoistedState.seqCounter += 1;
    return `${prefix}-${hoistedState.seqCounter}`;
  }

  const tx = {
    $queryRaw: vi.fn(async () => Array.from(hoistedState.ilabRuns.values(), (run) => ({ id: run.id }))),
    account: {
      findUnique: vi.fn(async ({ where }: { where: { provider_providerAccountId?: { provider: string; providerAccountId: string } } }) => {
        const key = `${where.provider_providerAccountId?.provider}:${where.provider_providerAccountId?.providerAccountId}`;
        const acc = hoistedState.accounts.get(key);
        if (!acc) return null;
        const user = hoistedState.users.get(String(acc.userId));
        if (!user) return null;
        const profile = Array.from(hoistedState.profiles.values()).find((p) => p.userId === user.id) ?? null;
        return { ...acc, user: { ...user, profile } };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        for (const [k, acc] of hoistedState.accounts.entries()) {
          if (acc.id === where.id) {
            const updated = { ...acc, ...data };
            hoistedState.accounts.set(k, updated);
            return updated;
          }
        }
        return null;
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
        if (where.id) return hoistedState.users.get(where.id) ?? null;
        if (where.email) {
          return Array.from(hoistedState.users.values()).find((u) => u.email === where.email) ?? null;
        }
        return null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.users.get(where.id)!;
        const updated = { ...cur, ...data };
        hoistedState.users.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('user');
        const profileInput = (data.profile as { create?: Record<string, unknown> } | undefined)?.create;
        const accountInput = (data.accounts as { create?: Record<string, unknown> } | undefined)?.create;
        const userRecord = {
          id,
          name: data.name ?? null,
          email: data.email ?? null,
          role: data.role ?? 'STUDENT',
          accountSource: data.accountSource ?? 'PLATFORM',
        };
        hoistedState.users.set(id, userRecord);
        if (profileInput) {
          const profileId = nextId('prof');
          hoistedState.profiles.set(profileId, { id: profileId, userId: id, ...profileInput });
        }
        if (accountInput) {
          const accountId = nextId('acc');
          const key = `${accountInput.provider}:${accountInput.providerAccountId}`;
          hoistedState.accounts.set(key, { id: accountId, userId: id, ...accountInput });
        }
        return userRecord;
      }),
    },
    studentProfile: {
      findFirst: vi.fn(async ({ where }: { where: { studentNumber?: string; userId?: string } }) => {
        return Array.from(hoistedState.profiles.values()).find(
          (p) => (where.studentNumber && p.studentNumber === where.studentNumber)
            || (where.userId && p.userId === where.userId),
        ) ?? null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { studentNumber?: string; userId?: string } }) => {
        return Array.from(hoistedState.profiles.values()).find(
          (p) => (where.studentNumber && p.studentNumber === where.studentNumber)
            || (where.userId && p.userId === where.userId),
        ) ?? null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.profiles.get(where.id)!;
        const updated = { ...cur, ...data };
        hoistedState.profiles.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('prof');
        const created = { id, ...data };
        hoistedState.profiles.set(id, created);
        return created;
      }),
    },
    ilabExperimentRun: {
      findFirst: vi.fn(async ({ where, orderBy }: { where: Record<string, unknown>; orderBy?: Array<Record<string, 'asc' | 'desc'>> }) => {
        const matches = Array.from(hoistedState.ilabRuns.values()).filter((r) => {
          if (where.userId && r.userId !== where.userId) return false;
          if (where.vesselId && r.vesselId !== where.vesselId) return false;
          if (where.status !== undefined && r.status !== where.status) return false;
          if (where.appId && r.appId !== where.appId) return false;
          if (where.ilabUsername && r.ilabUsername !== where.ilabUsername) return false;
          if (where.reportId && r.reportId !== where.reportId) return false;
          if (where.experimentVersion && r.experimentVersion !== where.experimentVersion) return false;
          const accessCond = where.accessToken as { not?: string } | undefined;
          if (accessCond?.not !== undefined && r.accessToken === accessCond.not) return false;
          const expiresCond = where.tokenExpiresAt as { gt?: Date } | undefined;
          if (expiresCond?.gt && (!(r.tokenExpiresAt instanceof Date) || r.tokenExpiresAt.getTime() <= expiresCond.gt.getTime())) return false;
          const uploadCond = where.uploadStatus as { not?: string } | undefined;
          if (uploadCond?.not && r.uploadStatus === uploadCond.not) return false;
          if (Array.isArray(where.OR)) {
            return where.OR.some((clause: Record<string, unknown>) => {
              const clauseNot = (clause.uploadStatus as { not?: string } | undefined)?.not;
              if (clause.status !== undefined && r.status === clause.status && (!clauseNot || r.uploadStatus !== clauseNot)) return true;
              const us = clause.uploadStatus as { in?: string[] } | undefined;
              if (us?.in && us.in.includes(String(r.uploadStatus))) return true;
              return false;
            });
          }
          return true;
        });
        if (Array.isArray(orderBy) && orderBy.length > 0 && matches.length > 1) {
          matches.sort((a, b) => {
            for (const rule of orderBy) {
              const [[key, dir]] = Object.entries(rule);
              const av = a[key] instanceof Date ? (a[key] as Date).getTime() : Number(a[key] ?? 0);
              const bv = b[key] instanceof Date ? (b[key] as Date).getTime() : Number(b[key] ?? 0);
              if (av !== bv) return dir === 'desc' ? bv - av : av - bv;
            }
            return 0;
          });
        }
        return matches[0] ?? null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id?: string; originId?: string } }) => {
        if (where.id) return hoistedState.ilabRuns.get(where.id) ?? null;
        if (where.originId) {
          return Array.from(hoistedState.ilabRuns.values()).find((r) => r.originId === where.originId) ?? null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('run');
        const created = { id, updatedAt: new Date(), ...data };
        hoistedState.ilabRuns.set(id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: { where: { id?: string; originId?: string }; data: Record<string, unknown> }) => {
        const target = where.id
          ? hoistedState.ilabRuns.get(where.id)
          : Array.from(hoistedState.ilabRuns.values()).find((r) => r.originId === where.originId);
        if (!target) return null;
        const updated = { ...target, ...data, updatedAt: new Date() };
        hoistedState.ilabRuns.set(String(target.id), updated);
        return updated;
      }),
      updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
        let count = 0;
        for (const [id, run] of hoistedState.ilabRuns.entries()) {
          if (where.originId && run.originId !== where.originId) continue;
          if (where.appId && run.appId !== where.appId) continue;
          if (where.ilabUsername && run.ilabUsername !== where.ilabUsername) continue;
          const notIn = (where.uploadStatus as { notIn?: string[] } | undefined)?.notIn;
          if (notIn && notIn.includes(String(run.uploadStatus))) continue;
          const notVal = (where.uploadStatus as { not?: string } | undefined)?.not;
          if (notVal && run.uploadStatus === notVal) continue;
          hoistedState.ilabRuns.set(id, { ...run, ...data, updatedAt: new Date() });
          count += 1;
        }
        return { count };
      }),
    },
    virtualSimulationReport: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string } }) => {
        if (where.id) return hoistedState.reports.get(where.id) ?? null;
        return null;
      }),
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        return Array.from(hoistedState.reports.values()).find((r) => (
          (!where.userId || r.userId === where.userId)
          && (!where.experimentKey || r.experimentKey === where.experimentKey)
          && (!where.clientRef || r.clientRef === where.clientRef)
        )) ?? null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.reports.get(where.id)!;
        const updated = { ...cur, ...data };
        hoistedState.reports.set(where.id, updated);
        return updated;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('rep');
        const created = { id, revision: 1, createdAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.reports.set(id, created);
        return created;
      }),
    },
    stepSubmissionAttempt: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; experimentKey: string } }) => {
        return hoistedState.attempts.filter(
          (a) => a.userId === where.userId && a.experimentKey === where.experimentKey,
        );
      }),
    },
  };

  return {
    state: hoistedState,
    mocks: {
      prisma: {
        ...tx,
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
      getServerAuthSession: vi.fn(async () => null),
    },
  };
});

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/lib/user-sync', () => ({
  initializeUserProgress: vi.fn(async () => undefined),
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/lib/lru-cache', () => ({
  sessionProfileCache: new Map(),
}));

import { emptyAiLedger, isAiUsageLedger } from '@/features/ilab/ai-data';
import {
  ACCOUNT_SOURCE_ILAB,
  applyIlabNextAuthSessionCookie,
  ensureIlabPlatformUser,
} from '@/features/ilab/adapters/ilab-account-service';
import {
  uploadCourseReportToIlab,
  uploadPartialCourseProgressToIlab,
} from '@/features/ilab/adapters/ilab-course-upload';
import {
  findRecoverableIlabRun,
  assertIlabRunAccess,
  mergeStepDrafts,
  saveIlabRunDraft,
} from '@/features/ilab/adapters/ilab-session-lifecycle';
import { syncPlatformReportForIlabRun } from '@/features/ilab/adapters/ilab-report-sync';
import { computeObjectiveCourseProvisionalScore } from '@/features/ilab/course-provisional-score';
import { buildIlabUploadBody, formatIlabProjectTitle } from '@/features/ilab/payload';
import { ilabConfig, uploadWithAutoRefresh } from '@/features/ilab/session-shared';
import { recordSimulationKonlingAiUsage } from '@/features/ilab/adapters/konling-ai-ledger';
import { exchangeIlabTicket, extractIlabUserProfileClaims } from '@/features/ilab/ilab-client';
import { resolveServerOwnedChatPageContext } from '@/lib/ai/chat-context-boundary';
import { getStepAIContext } from '@/lib/course-ai-contexts';
import { summarizeVesselReview, vesselCourseStepReviewLimits } from '../course-report-review-contract';

function encodeUnsignedJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.sig`;
}

describe('iLab auth, Konling AI registration/ledger, and state recovery', () => {
  beforeEach(() => {
    state.users.clear();
    state.profiles.clear();
    state.accounts.clear();
    state.ilabRuns.clear();
    state.reports.clear();
    state.attempts.length = 0;
    state.seqCounter = 0;
    vi.clearAllMocks();
    process.env.NEXTAUTH_SECRET = 'test-ilab-auth-secret-1234567890';
    process.env.ILAB_APP_ID = 'app-test-1';
    process.env.ILAB_SECRET = 'secret-test-1';
    process.env.ILAB_BASE_URL = 'https://ilab.example.test';
    delete process.env.ILAB_DEV_BYPASS;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requires the active account to own iLab records and rejects a stale grant from another account', async () => {
    const run = { userId: 'ilab-owner', appId: 'app-test-1', ilabUsername: 'ilab_u1' };
    const grant = { v: 1 as const, appId: run.appId, username: run.ilabUsername,
      displayName: '实验空间同学', accessToken: 'test-token', issuedAtMs: Date.now(), bypass: false };
    await expect(assertIlabRunAccess(run, { userId: run.userId, grant })).resolves.toBeUndefined();
    await expect(assertIlabRunAccess(run, {})).rejects.toMatchObject({ status: 403 });
    await expect(assertIlabRunAccess(run, { userId: 'another-account', grant })).rejects.toMatchObject({ status: 403 });
    await expect(assertIlabRunAccess({ ...run, userId: null }, { grant })).resolves.toBeUndefined();
  });

  it('extracts comprehensive claims across envelope, nested user/data, JWT accessToken and ticket while ignoring status envelope code', () => {
    const ticketJwt = encodeUnsignedJwt({
      college: '自动化学院',
      enrollYear: '2024',
      phone: '13800138000',
    });
    const accessJwt = encodeUnsignedJwt({
      sub: 'u_jwt',
      majorName: '自动化',
      sex: '女',
    });

    const claims = extractIlabUserProfileClaims(
      {
        code: 0,
        msg: '成功',
        status: 'ok',
        un: 'ilab_2024001',
        dis: '陈航',
        user: {
          studentNo: '202401001',
          email: 'ChenHang@Example.EDU.CN',
        },
        data: {
          schoolName: '江苏科技大学',
          className: '控制2401',
        },
      },
      accessJwt,
      ticketJwt,
    );

    expect(claims.username).toBe('ilab_2024001');
    expect(claims.displayName).toBe('陈航');
    expect(claims.studentNumber).toBe('202401001');
    expect(claims.email).toBe('chenhang@example.edu.cn');
    expect(claims.school).toBe('江苏科技大学');
    expect(claims.department).toBe('自动化学院');
    expect(claims.major).toBe('自动化');
    expect(claims.className).toBe('控制2401');
    expect(claims.year).toBe(2024);
    expect(claims.phone).toBe('13800138000');
    expect(claims.gender).toBe('女');
    expect(claims.rawAttributes.code).toBeUndefined();
    expect(claims.rawAttributes.status).toBeUndefined();
  });

  it('idempotently provisions ILAB user + StudentProfile + Account and avoids conflicting email/studentNumber', async () => {
    const first = await ensureIlabPlatformUser({
      appId: 'app-test-1',
      token: {
        accessToken: 'tok-1',
        username: 'ilab_s1',
        displayName: '王海洋',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_s1',
          displayName: '王海洋',
          studentNumber: 'S2026001',
          email: 'why@just.edu.cn',
          className: '海工2401',
          major: '船舶控制',
          year: 2024,
          rawAttributes: {},
        },
      },
    });

    expect(first.created).toBe(true);
    expect(first.user.accountSource).toBe(ACCOUNT_SOURCE_ILAB);
    expect(first.user.email).toBe('why@just.edu.cn');
    expect(state.profiles.size).toBe(1);
    expect(Array.from(state.profiles.values())[0]).toMatchObject({
      studentNumber: 'S2026001',
      className: '海工2401',
      major: '船舶控制',
      year: '2024',
    });

    const repeat = await ensureIlabPlatformUser({
      appId: 'app-test-1',
      token: {
        accessToken: 'tok-2',
        username: 'ilab_s1',
        displayName: '王海洋（更新）',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
      },
    });
    expect(repeat.created).toBe(false);
    expect(repeat.user.id).toBe(first.user.id);
    expect(state.users.size).toBe(1);

    // 另一名学生误带相同 email 与 studentNumber 时安全避让不冲突
    const second = await ensureIlabPlatformUser({
      appId: 'app-test-1',
      token: {
        accessToken: 'tok-3',
        username: 'ilab_s2',
        displayName: '李航',
        expiresAtMs: Date.now() + 3600_000,
        bypass: false,
        profileClaims: {
          username: 'ilab_s2',
          displayName: '李航',
          studentNumber: 'S2026001',
          email: 'why@just.edu.cn',
          rawAttributes: {},
        },
      },
    });
    expect(second.created).toBe(true);
    expect(second.user.id).not.toBe(first.user.id);
    expect(second.user.email).toBeNull();
    const secondProfile = Array.from(state.profiles.values()).find((p) => p.userId === second.user.id);
    expect(secondProfile?.studentNumber).toBe('ilab_s2');
  });

  it('mints a NextAuth JWT session cookie decodable with exact user id and role', async () => {
    const response = NextResponse.json({ ok: true });
    await applyIlabNextAuthSessionCookie(
      response,
      { id: 'user-ilab-99', name: '张海工', email: 'zhang@just.edu.cn', role: 'STUDENT' },
      new Request('http://localhost:3000/api/ilab/grant'),
    );

    const cookie = response.cookies.get('next-auth.session-token');
    expect(cookie?.value).toBeTruthy();

    const decoded = await decode({
      token: cookie!.value,
      secret: process.env.NEXTAUTH_SECRET!,
    });
    expect(decoded).toMatchObject({
      sub: 'user-ilab-99',
      id: 'user-ilab-99',
      name: '张海工',
      email: 'zhang@just.edu.cn',
      role: 'STUDENT',
    });
  });

  it('registers all 7 simulation courses (20 steps each) in AI context & records Konling usage into active run ledger', async () => {
    const simulationCourses: Array<{ courseId: string; stepPrefix: string; expectedVessel: string }> = [
      { courseId: 'destroyer-heading-experiment', stepPrefix: 'destroyer-step', expectedVessel: 'destroyer-055' },
      { courseId: 'lng-berthing-experiment', stepPrefix: 'lng-berthing-step', expectedVessel: 'fleet-lng-changheng' },
      { courseId: 'container-voyage-experiment', stepPrefix: 'container-voyage-step', expectedVessel: 'fleet-container-msc' },
      { courseId: 'cruise-comfort-experiment', stepPrefix: 'cruise-comfort-step', expectedVessel: 'fleet-cruise-adora' },
      { courseId: 'drilling-dp-experiment', stepPrefix: 'drilling-dp-step', expectedVessel: 'fleet-drill-hysy981' },
      { courseId: 'icebreaker-ice-experiment', stepPrefix: 'icebreaker-ice-step', expectedVessel: 'fleet-icebreaker-xuelong' },
      { courseId: 'dredger-mode-experiment', stepPrefix: 'dredger-mode-step', expectedVessel: 'fleet-dredger-tianjing' },
    ];

    for (const course of simulationCourses) {
      for (let seq = 1; seq <= 20; seq += 1) {
        const stepId = `${course.stepPrefix}-${seq}`;
        expect(getStepAIContext(course.courseId, stepId)).not.toBeNull();
        const serverOwned = resolveServerOwnedChatPageContext({ courseId: course.courseId, stepId });
        expect(serverOwned.ok).toBe(true);
      }
    }

    state.ilabRuns.set('run-lng-1', {
      id: 'run-lng-1',
      originId: 'ves_lng_1',
      userId: 'user-1',
      vesselId: 'fleet-lng-changheng',
      status: 2,
      aiLedger: emptyAiLedger(),
      updatedAt: new Date(),
    });

    await recordSimulationKonlingAiUsage({
      userId: 'user-1',
      courseId: 'lng-berthing-experiment',
      stepId: 'lng-berthing-step-3',
      model: 'Qwen/Qwen3-235B-A22B',
      provider: 'siliconflow',
      endpoint: 'https://api.siliconflow.cn/v1',
      inputTokens: 420,
      outputTokens: 185,
    });

    const updated = state.ilabRuns.get('run-lng-1')!;
    expect(isAiUsageLedger(updated.aiLedger)).toBe(true);
    const ledger = updated.aiLedger as ReturnType<typeof emptyAiLedger>;
    expect(ledger.callCount).toBe(1);
    expect(ledger.inputTokens).toBe(420);
    expect(ledger.outputTokens).toBe(185);
    expect(ledger.models?.[0]?.model).toBe('Qwen/Qwen3-235B-A22B');
  });

  it('recovers unfinished runs with stepDrafts across fresh iLab ticket re-entry', async () => {
    state.ilabRuns.set('run-1', {
      id: 'run-1',
      originId: 'dds_rec_1',
      userId: 'user-ilab-1',
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '陈海',
      accessToken: 'old-token',
      tokenExpiresAt: new Date(Date.now() + 600_000),
      status: 2,
      uploadStatus: 'pending',
      stepDrafts: mergeStepDrafts(null, { activeSeq: 7, seq: 7, readings: { prediction: '超调小于10%' } }),
      updatedAt: new Date(),
    });

    const saved = await saveIlabRunDraft({
      originId: 'dds_rec_1',
      expectedVesselId: 'destroyer-055',
      actor: { userId: 'user-ilab-1', grant: null },
      activeSeq: 8,
      seq: 8,
      readings: { prediction: '加入积分限幅抑制饱和' },
    });
    expect(saved.activeSeq).toBe(8);
    expect(saved.bySeq['8']?.prediction).toBe('加入积分限幅抑制饱和');

    const recovered = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      actor: {
        kind: 'ilab',
        userId: 'user-ilab-1',
        displayName: '陈海',
        user: {
          id: 'user-ilab-1',
          name: '陈海',
          email: null,
          role: 'STUDENT',
          accountSource: ACCOUNT_SOURCE_ILAB,
        },
        grantToSet: {
          v: 1,
          appId: 'app-test-1',
          username: 'ilab_u1',
          displayName: '陈海',
          accessToken: 'fresh-ticket-token',
          issuedAtMs: Date.now(),
          expiresAtMs: Date.now() + 7200_000,
          bypass: false,
          userId: 'user-ilab-1',
        },
      },
    });

    expect(recovered?.originId).toBe('dds_rec_1');
    expect(recovered?.accessToken).toBe('fresh-ticket-token');
  });

  it('preserves VirtualSimulationReport on upload failure and completes idempotently on retry', async () => {
    const runId = 'run-upload-1';
    state.ilabRuns.set(runId, {
      id: runId,
      originId: 'dds_up_1',
      userId: 'user-1',
      reportId: null,
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '赵帆',
      accessToken: 'valid-token',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(1_700_000_000_000),
      createdAt: new Date(1_700_000_000_000),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(),
    });

    const synced = await syncPlatformReportForIlabRun({
      runId,
      userId: 'user-1',
      experimentKey: 'destroyer',
      experimentVersion: 'seven-vessel-2026.11.14',
      title: '055型驱逐舰航向控制实验',
      score: 92,
      maxScore: 100,
      reportHtml: '<html><body><p>完整课程实验报告</p></body></html>',
      stepScores: [],
    });
    expect(synced.reportId).toBeTruthy();

    state.reports.set(synced.reportId!, {
      ...state.reports.get(synced.reportId!)!,
      clientRef: '11111111-1111-4111-8111-111111111111',
      status: 'draft',
    });

    for (let seq = 1; seq <= 20; seq += 1) {
      state.attempts.push({
        id: `att-${seq}`,
        userId: 'user-1',
        experimentKey: 'destroyer:11111111-1111-4111-8111-111111111111',
        stepKey: `destroyer-step-${seq}`,
        attemptSeq: 1,
        status: 'submitted',
        selectedFinalAt: null,
        explanation: `步骤 ${seq} 完成`,
        createdAt: new Date(1_700_000_000_000 + seq * 3_000),
        updatedAt: new Date(1_700_000_000_000 + seq * 3_000),
      });
    }

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ETIMEDOUT')));

    const draftOutcome = await uploadCourseReportToIlab({
      reportId: synced.reportId!, actorUserId: 'user-1', originId: 'dds_up_1',
    });
    expect(draftOutcome).toMatchObject({ uploaded: false, retryableUpload: false });
    expect(globalThis.fetch).not.toHaveBeenCalled();

    // 20 步正式提交即应计算客观初评（20 步全 submitted = 100 分）并立即尝试回传，无需等待教师终审
    state.reports.set(synced.reportId!, {
      ...state.reports.get(synced.reportId!)!,
      status: 'submitted',
      score: 100,
    });

    const failedOutcome = await uploadCourseReportToIlab({
      reportId: synced.reportId!,
      actorUserId: 'user-1',
      originId: 'dds_up_1',
    });

    expect(failedOutcome.uploaded).toBe(false);
    expect(failedOutcome.retryableUpload).toBe(true);
    expect(failedOutcome.score).toBe(100);
    expect(state.reports.get(synced.reportId!)?.status).toBe('submitted');
    expect(state.ilabRuns.get(runId)?.uploadStatus).toBe('failed');
    expect(state.ilabRuns.get(runId)?.reportId).toBe(synced.reportId);

    const uploadInput = {
      reportId: synced.reportId!, actorUserId: 'user-1', originId: 'dds_up_1',
    };
    const attachmentFailure = vi.fn(async (request: RequestInfo | URL) =>
      String(request).includes('data_upload')
        ? new Response(JSON.stringify({ code: 0, msg: 'ok' }))
        : new Response(JSON.stringify({ code: 11, msg: '附件暂不可用' })));
    vi.stubGlobal('fetch', attachmentFailure);
    await expect(uploadCourseReportToIlab(uploadInput)).resolves.toMatchObject({ uploaded: false, retryableUpload: true });
    const scoreReceipt = state.ilabRuns.get(runId)!;
    expect(scoreReceipt).toMatchObject({ status: 1, uploadStatus: 'score-uploaded', score: 100 });
    state.ilabRuns.set(runId, {
      ...scoreReceipt, accessToken: 'renewed-token', tokenExpiresAt: new Date(Date.now() + 24 * 3600_000 - 6000),
    });

    const attachmentRetry = vi.fn(async () => new Response(JSON.stringify({ code: 0, msg: 'ok' })));
    vi.stubGlobal('fetch', attachmentRetry);

    const retryOutcome = await uploadCourseReportToIlab({
      reportId: synced.reportId!,
      actorUserId: 'user-1',
      originId: 'dds_up_1',
    });

    expect(retryOutcome.uploaded).toBe(true);
    expect(attachmentRetry).toHaveBeenCalledTimes(1);
    expect(state.ilabRuns.get(runId)?.timeUsedSeconds).toBe(scoreReceipt.timeUsedSeconds);
    expect(retryOutcome.retryableUpload).toBe(false);
    expect(retryOutcome.score).toBe(100);
    expect(state.ilabRuns.get(runId)?.status).toBe(1);
    expect(state.ilabRuns.get(runId)?.uploadStatus).toBe('uploaded');
    expect(state.ilabRuns.get(runId)?.score).toBe(100);
    expect(state.reports.size).toBe(1);
  });

  it('uploads status=2 partial progress with isolated originId without locking primary session', async () => {
    const startMs = Date.now() - 180_000;
    state.ilabRuns.set('run-partial-1', {
      id: 'run-partial-1',
      originId: 'dds_main_round_1',
      userId: 'user-1',
      reportId: null,
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '赵帆',
      accessToken: 'valid-token',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      stepDrafts: { activeSeq: 2, bySeq: {}, courseState: { reportClientRef: 'ref-partial-1' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(),
    });

    state.attempts.push({
      id: 'att-part-1',
      userId: 'user-1',
      experimentKey: 'destroyer:ref-partial-1',
      stepKey: 'destroyer-step-1',
      attemptSeq: 1,
      status: 'submitted',
      selectedFinalAt: null,
      explanation: '第一步完成',
      createdAt: new Date(startMs + 60_000),
      updatedAt: new Date(startMs + 60_000),
    });

    const sentPayloads: Array<{ url: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const body = url.includes('data_upload') && typeof init?.body === 'string'
        ? JSON.parse(init.body) as Record<string, unknown>
        : {};
      sentPayloads.push({ url, body });
      return new Response(JSON.stringify({ code: 0, msg: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }));

    const outcome = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer',
      actorUserId: 'user-1',
      originId: 'dds_main_round_1',
      reportClientRef: 'ref-partial-1',
    });

    expect(outcome.uploaded).toBe(true);
    expect(outcome.isPartial).toBe(true);
    expect(outcome.originId).toBe('dds_main_round_1');
    expect(outcome.uploadedStepCount).toBe(1);
    expect(outcome.score).toBe(3);
    expect(outcome.timeUsedSeconds).toBeGreaterThanOrEqual(170);

    const scoreUpload = sentPayloads.find((item) => item.url.includes('data_upload'))?.body;
    expect(scoreUpload?.status).toBe(2);
    expect(scoreUpload?.originId).toBe('dds_main_round_1');
    expect(Array.isArray(scoreUpload?.steps)).toBe(true);
    expect(scoreUpload?.steps as unknown[]).toHaveLength(1);

    // 原主会话原地更新为 partial-uploaded / status=2，确保后续同一实验 ID 更新并可继续完成第 20 步正式回传
    const primary = state.ilabRuns.get('run-partial-1');
    expect(primary?.status).toBe(2);
    expect(primary?.uploadStatus).toBe('partial-uploaded');
    expect(primary?.originId).toBe('dds_main_round_1');
    expect(state.ilabRuns.size).toBe(1);

    // findRecoverableIlabRun 仍能找回该唯一主会话
    const recovered = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      actor: {
        kind: 'platform',
        userId: 'user-1',
        displayName: '赵帆',
        user: null,
        grantToSet: null,
      },
    });
    expect(recovered?.originId).toBe('dds_main_round_1');
  });

  it('uses the matching upstream issuance and preserves the original round and rejection after reauthorization', async () => {
    const yesterdayStartMs = Date.now() - 12 * 60 * 60 * 1000;
    const tokenIssuedMs = Date.now() - 60 * 60 * 1000;
    const tokenExpiresMs = tokenIssuedMs + 2 * 60 * 60 * 1000;

    state.ilabRuns.set('run-cross-day', {
      id: 'run-cross-day',
      originId: 'dds_cross_day_1',
      userId: 'user-1',
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      appId: '110382',
      ilabUsername: 'mj_8063928',
      displayName: '张敏',
      accessToken: 'fresh-token',
      tokenExpiresAt: new Date(tokenExpiresMs),
      startTimeMs: BigInt(yesterdayStartMs),
      createdAt: new Date(yesterdayStartMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      stepDrafts: { activeSeq: 2, bySeq: {}, courseState: { reportClientRef: 'ref-cross-day',
        tokenIssuedAtMs: tokenIssuedMs, tokenTimingExpiresAtMs: tokenExpiresMs } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(),
    });

    state.attempts.push({
      id: 'att-cross-day-1',
      userId: 'user-1',
      experimentKey: 'destroyer:ref-cross-day',
      stepKey: 'destroyer-step-1',
      attemptSeq: 1,
      status: 'submitted',
      selectedFinalAt: null,
      explanation: '已完成通道配对',
      createdAt: new Date(tokenIssuedMs + 5 * 60 * 1000),
      updatedAt: new Date(tokenIssuedMs + 5 * 60 * 1000),
    });

    const sentPayloads: Array<Record<string, unknown>> = [];
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('data_upload') && typeof init?.body === 'string') {
        sentPayloads.push(JSON.parse(init.body) as Record<string, unknown>);
        return new Response(JSON.stringify({ code: 11, error: '数据错误：非法实验开始时间' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ code: 0, msg: 'ok' }), { status: 200 });
    }));

    const outcome = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer',
      actorUserId: 'user-1',
      originId: 'dds_cross_day_1',
      reportClientRef: 'ref-cross-day',
    });

    expect(outcome.uploaded).toBe(false);
    expect(outcome.message).toContain('数据错误：非法实验开始时间');
    expect(sentPayloads).toHaveLength(1);
    expect(Number(sentPayloads[0]?.startTime)).toBeGreaterThanOrEqual(tokenIssuedMs + 1000);

    const primaryEntry = state.ilabRuns.get('run-cross-day');
    expect(state.ilabRuns.size).toBe(1);
    expect(primaryEntry?.uploadStatus).toBe('failed');
    expect(primaryEntry?.uploadResult).toMatchObject({
      code: 11,
      error: '数据错误：非法实验开始时间',
    });

    // 新授权保留原实验开始时间，并单独记录外部凭据的时段。
    const recovered = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      actor: {
        kind: 'ilab',
        userId: 'user-1',
        displayName: '张敏',
        user: { id: 'user-1', email: 'mj@example.com', name: '张敏', role: 'USER', accountSource: ACCOUNT_SOURCE_ILAB },
        grantToSet: {
          v: 1,
          appId: '110382',
          username: 'mj_8063928',
          displayName: '张敏',
          accessToken: 'newer-token',
          issuedAtMs: Date.now(),
          upstreamCreatedAtMs: tokenIssuedMs,
          expiresAtMs: tokenExpiresMs,
          bypass: false,
          userId: 'user-1',
        },
      },
    });
    expect(Number(recovered?.startTimeMs)).toBe(yesterdayStartMs);
    expect((recovered?.stepDrafts as { courseState?: { tokenIssuedAtMs?: number } })?.courseState?.tokenIssuedAtMs).toBe(tokenIssuedMs);
  });

  it('exchangeIlabTicket parses create_time into createdAtMs', async () => {
    const createMs = Date.UTC(2026, 11, 1, 0, 43, 52);
    const expiresMs = createMs + 24 * 60 * 60 * 1000;
    const token = await exchangeIlabTicket({
      ticket: 'tkt-1',
      appId: '110382',
      secret: 'sec-1',
      baseUrl: 'https://www.ilab-x.com',
      devBypass: false,
      fetcher: vi.fn(async () => new Response(JSON.stringify({
        code: 0,
        access_token: 'tok-abc',
        un: 'mj_8063928',
        dis: '张敏',
        create_time: createMs,
        expires_time: expiresMs,
      }), { status: 200 })),
    });
    expect(token.createdAtMs).toBe(createMs);
    expect(token.expiresAtMs).toBe(expiresMs);
  });

  it('excludes rejected model_mismatch/invalid_run steps from partial upload and deduplicates repeats within 15s', async () => {
    const startMs = Date.now() - 300_000;
    state.ilabRuns.set('run-partial-filter', {
      id: 'run-partial-filter',
      originId: 'dds_filter_1',
      userId: 'user-1',
      reportId: null,
      vesselId: 'destroyer-055',
      experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '赵帆',
      accessToken: 'valid-token',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      stepDrafts: { activeSeq: 9, bySeq: {}, courseState: { reportClientRef: 'ref-filter-1' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(),
    });

    for (const [seq, status] of [
      [1, 'submitted'],
      [2, 'submitted'],
      [9, 'model_mismatch'],
      [10, 'invalid_run'],
    ] as const) {
      state.attempts.push({
        id: `att-filter-${seq}`,
        userId: 'user-1',
        experimentKey: 'destroyer:ref-filter-1',
        stepKey: `destroyer-step-${seq}`,
        attemptSeq: 1,
        status,
        selectedFinalAt: null,
        explanation: `step ${seq}`,
        createdAt: new Date(startMs + seq * 20_000),
        updatedAt: new Date(startMs + seq * 20_000),
      });
    }

    const expectedProvisional = computeObjectiveCourseProvisionalScore(
      new Map([
        [1, [{ attemptSeq: 1, status: 'submitted', selectedFinalAt: null }]],
        [2, [{ attemptSeq: 1, status: 'submitted', selectedFinalAt: null }]],
        [9, [{ attemptSeq: 1, status: 'model_mismatch', selectedFinalAt: null }]],
        [10, [{ attemptSeq: 1, status: 'invalid_run', selectedFinalAt: null }]],
      ]),
      { onlyAccepted: true },
    );

    const fetchMock = vi.fn().mockImplementation(async () => (
      new Response(JSON.stringify({ code: 0, msg: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    ));
    vi.stubGlobal('fetch', fetchMock);

    const first = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer',
      actorUserId: 'user-1',
      originId: 'dds_filter_1',
      reportClientRef: 'ref-filter-1',
    });

    expect(first.uploaded).toBe(true);
    expect(first.uploadedStepCount).toBe(2);
    expect(first.score).toBe(expectedProvisional.totalScore);
    const dataUploadCallsAfterFirst = fetchMock.mock.calls.filter(([url]) => String(url).includes('data_upload'));
    expect(dataUploadCallsAfterFirst).toHaveLength(1);
    const firstPayload = JSON.parse(String(dataUploadCallsAfterFirst[0]?.[1]?.body ?? '{}')) as { steps?: Array<{ seq?: number }> };
    expect(firstPayload.steps).toHaveLength(2);

    // 15 秒内步数与初评无变化，不重复打实验空间 data_upload
    const second = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer',
      actorUserId: 'user-1',
      originId: 'dds_filter_1',
      reportClientRef: 'ref-filter-1',
    });
    expect(second.uploaded).toBe(true);
    const dataUploadCallsAfterSecond = fetchMock.mock.calls.filter(([url]) => String(url).includes('data_upload'));
    expect(dataUploadCallsAfterSecond).toHaveLength(1);
  });

  it('renews with the original ticket token on an explicit expiry error and retries the same round', async () => {
    const now = Date.now();
    const appId = 'app-test-1';
    const username = 'qa-refresh';
    const original = { accessToken: 'original-ticket-token', username, displayName: '续期测试',
      expiresAtMs: now - 120_000, bypass: false };
    const { user } = await ensureIlabPlatformUser({ appId, token: original, fromTicket: true });
    await ensureIlabPlatformUser({ appId, token: { ...original, accessToken: 'previous-renewal',
      expiresAtMs: now + 120_000 } });
    const run = {
      id: 'run-renewal',
      originId: 'same_round',
      userId: user.id,
      appId,
      ilabUsername: username,
      displayName: original.displayName,
      accessToken: 'previous-renewal',
      tokenExpiresAt: new Date(now + 120_000),
      uploadStatus: 'pending',
      vesselId: 'fleet-cruise-adora',
      status: 2,
      startTimeMs: BigInt(now - 90_000),
      createdAt: new Date(now - 90_000),
    };
    state.ilabRuns.set(run.id, run);
    const upload = buildIlabUploadBody({ username, appId, originId: run.originId, childProjectTitle: '邮轮',
      status: 2, steps: [], ledger: emptyAiLedger(), runStartTimeMs: now - 90_000 });
    const scoreFetcher = vi.fn<typeof fetch>()
      .mockImplementationOnce(async () => Response.json({ code: 1, msg: '参数错误：access_token超时' }))
      .mockImplementationOnce(async () => Response.json({ code: 0 }));
    const reportFetcher = vi.fn<typeof fetch>(async () => Response.json({ code: 0 }));
    const refreshFetcher = vi.fn<typeof fetch>(async () => Response.json({
      code: 0, access_token: 'next-renewal', create_time: now, expires_time: now + 2 * 3600_000,
    }));
    const outcome = await uploadWithAutoRefresh({
      run, config: ilabConfig(), upload, reportFilename: 'course.html', reportTitle: '邮轮',
      reportHtml: '<p>对照</p>', targetUploadStatus: 'partial-uploaded', scoreFetcher, reportFetcher, refreshFetcher,
    });
    const requestToken = (url: RequestInfo | URL) => new URL(String(url)).searchParams.get('access_token');
    expect(refreshFetcher).toHaveBeenCalledTimes(1);
    expect(requestToken(refreshFetcher.mock.calls[0]![0])).toBe(original.accessToken);
    expect(scoreFetcher.mock.calls.map(([url]) => requestToken(url))).toEqual(['previous-renewal', 'next-renewal']);
    expect(scoreFetcher.mock.calls.map(([, options]) => JSON.parse(String(options?.body)).originId))
      .toEqual([run.originId, run.originId]);
    expect(requestToken(reportFetcher.mock.calls[0]![0])).toBe('next-renewal');
    expect(outcome.refreshedGrant).toMatchObject({ upstreamCreatedAtMs: now, username, expiresAtMs: now + 2 * 3600_000 });
    const recovered = await findRecoverableIlabRun({
      vesselId: run.vesselId,
      actor: { kind: 'ilab', userId: user.id, displayName: original.displayName, user,
        grantToSet: { v: 1, appId, username, displayName: original.displayName,
          accessToken: 'previous-renewal', issuedAtMs: now - 1000,
          expiresAtMs: now + 120_000, bypass: false, userId: user.id } },
    });
    expect(recovered).toMatchObject({ originId: run.originId, accessToken: 'next-renewal' });
  });

  it('adopts a newer valid DB token for the same user and retries code=18 on uploadWithAutoRefresh', async () => {
    const now = Date.now();
    const olderExp = new Date(now + 12 * 3600_000);
    const newerExp = new Date(now + 23 * 3600_000);
    const startMs = now - 60_000;

    state.ilabRuns.set('run-older', {
      id: 'run-older',
      originId: 'dds_older_1',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '赵帆',
      accessToken: 'stale-token-over-10',
      tokenExpiresAt: olderExp,
      startTimeMs: BigInt(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now - 5000),
    });

    const upload = buildIlabUploadBody({
      username: 'ilab_u1',
      appId: 'app-test-1',
      originId: 'dds_older_1',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 1,
      runStartTimeMs: startMs,
      nowMs: now,
      steps: Array.from({ length: 10 }, (_, idx) => ({
        seq: idx + 1,
        title: `${idx + 1}. 实验步骤`,
        startTime: startMs + idx * 5000,
        endTime: startMs + idx * 5000 + 4000,
        timeUsed: 4,
        expectTime: 60,
        earnedPoints: 5,
        maxPoints: 5,
        repeatCount: 1,
        evaluation: '已完成并提交本步实验证据与推理',
        scoringModel: '预测+仿真采样+因果解释',
        remarks: 'ok',
      })),
      ledger: emptyAiLedger(),
    });

    // Scenario A: pre-existing newer run in DB is adopted proactively before upload
    state.ilabRuns.set('run-newer-active', {
      id: 'run-newer-active',
      originId: 'dds_newer_other',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '赵帆',
      accessToken: 'fresh-db-token-1',
      tokenExpiresAt: newerExp,
      startTimeMs: BigInt(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now),
    });

    const tokensUsed: string[] = [];
    const scoreFetcher = vi.fn(async (url: RequestInfo | URL) => {
      const parsed = new URL(String(url));
      tokensUsed.push(parsed.searchParams.get('access_token') ?? '');
      return new Response(JSON.stringify({ code: 0, msg: 'ok' }), { status: 200 });
    });

    let reportCall = 0;
    const reportFetcher = vi.fn(async (url: RequestInfo | URL) => {
      reportCall += 1;
      const parsed = new URL(String(url));
      const tok = parsed.searchParams.get('access_token') ?? '';
      if (reportCall === 1) {
        // Concurrent request stored an even newer token after score succeeded, causing code 18 on report upload
        state.ilabRuns.set('run-newest-concurrent', {
          id: 'run-newest-concurrent',
          originId: 'dds_newest_concurrent',
          userId: 'user-1',
          appId: 'app-test-1',
          ilabUsername: 'ilab_u1',
          displayName: '赵帆',
          accessToken: 'fresh-db-token-2',
          tokenExpiresAt: new Date(newerExp.getTime() + 60_000),
          startTimeMs: BigInt(startMs),
          status: 2,
          score: 0,
          uploadStatus: 'pending',
          stepDrafts: {},
          aiLedger: emptyAiLedger(),
          reportHtml: null,
          updatedAt: new Date(now + 1000),
        });
        return new Response(JSON.stringify({ code: 18, msg: 'access_token使用超过10次' }), { status: 200 });
      }
      tokensUsed.push(tok);
      return new Response(JSON.stringify({ code: 0, msg: 'ok' }), { status: 200 });
    });

    const refreshFetcher = vi.fn(async () => new Response(JSON.stringify({ code: 1, msg: 'refresh disabled' }), { status: 500 }));

    const result = await uploadWithAutoRefresh({
      run: {
        originId: 'dds_older_1',
        appId: 'app-test-1',
        ilabUsername: 'ilab_u1',
        displayName: '赵帆',
        accessToken: 'stale-token-over-10',
        tokenExpiresAt: olderExp,
        uploadStatus: 'pending',
        userId: 'user-1',
      },
      config: ilabConfig(),
      upload,
      reportFilename: 'report.html',
      reportTitle: '实验报告',
      reportHtml: '<p>ok</p>',
      scoreFetcher,
      reportFetcher,
      refreshFetcher,
    });

    expect(tokensUsed).toContain('fresh-db-token-1');
    expect(tokensUsed).toContain('fresh-db-token-2');
    expect(result.refreshedGrant?.accessToken).toBe('fresh-db-token-2');
  });
});
