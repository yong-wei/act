import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decode } from 'next-auth/jwt';
import { NextResponse } from 'next/server';

const { state, mocks } = vi.hoisted(() => {
  const hoistedState = {
    schools: new Map<string, Record<string, unknown>>(),
    users: new Map<string, Record<string, unknown>>(),
    profiles: new Map<string, Record<string, unknown>>(),
    accounts: new Map<string, Record<string, unknown>>(),
    ilabIdentityLinks: new Map<string, Record<string, unknown>>(),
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
    $executeRaw: vi.fn(async () => 0),
    $queryRaw: vi.fn(async () => Array.from(hoistedState.ilabRuns.values(), (run) => ({ id: run.id }))),
    school: {
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        const matches = Array.from(hoistedState.schools.values()).filter((s) => {
          if (where?.isActive !== undefined && s.isActive !== where.isActive) return false;
          if (Array.isArray(where?.OR)) {
            return where.OR.some((clause: Record<string, unknown>) => {
              const nameCond = clause.name as { equals?: string } | undefined;
              const codeCond = clause.code as { equals?: string } | undefined;
              if (nameCond?.equals && String(s.name ?? '').toLowerCase() === nameCond.equals.toLowerCase()) return true;
              if (codeCond?.equals && String(s.code ?? '').toLowerCase() === codeCond.equals.toLowerCase()) return true;
              return false;
            });
          }
          return true;
        });
        return matches[0] ?? null;
      }),
    },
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
      findFirst: vi.fn(async ({ where }: { where: { userId?: string; provider?: string; providerAccountId?: string | { not?: string } } }) => {
        return Array.from(hoistedState.accounts.values()).find((acc) => {
          if (where.userId && acc.userId !== where.userId) return false;
          if (where.provider && acc.provider !== where.provider) return false;
          if (typeof where.providerAccountId === 'string' && acc.providerAccountId !== where.providerAccountId) return false;
          if (where.providerAccountId && typeof where.providerAccountId === 'object' && where.providerAccountId.not !== undefined) {
            if (acc.providerAccountId === where.providerAccountId.not) return false;
          }
          return true;
        }) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('acc');
        const created = { id, ...data };
        const key = `${data.provider}:${data.providerAccountId}`;
        hoistedState.accounts.set(key, created);
        return created;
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
    ilabIdentityLink: {
      upsert: vi.fn(async ({ where, create, update }: { where: { providerAccountId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const existing = hoistedState.ilabIdentityLinks.get(where.providerAccountId);
        if (existing) {
          const updated = { ...existing, ...update, updatedAt: new Date() };
          hoistedState.ilabIdentityLinks.set(where.providerAccountId, updated);
          return updated;
        }
        const created = { id: nextId('ilink'), pairedAt: new Date(), updatedAt: new Date(), ...create };
        hoistedState.ilabIdentityLinks.set(where.providerAccountId, created);
        return created;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const created = { id: nextId('ilink'), pairedAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.ilabIdentityLinks.set(String(data.providerAccountId), created);
        return created;
      }),
    },
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string; loginName?: string } }) => {
        if (where.id) return hoistedState.users.get(where.id) ?? null;
        if (where.email) {
          return Array.from(hoistedState.users.values()).find((u) => u.email === where.email) ?? null;
        }
        if (where.loginName) {
          return Array.from(hoistedState.users.values()).find((u) => u.loginName === where.loginName) ?? null;
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, take }: { where?: Record<string, unknown>; take?: number }) => {
        let list = Array.from(hoistedState.users.values()).filter((u) => {
          if (!where) return true;
          if (where.schoolId !== undefined && u.schoolId !== where.schoolId) return false;
          if (where.role !== undefined && u.role !== where.role) return false;
          const nameCond = where.name as { equals?: string } | undefined;
          if (nameCond?.equals && String(u.name ?? '').toLowerCase() !== nameCond.equals.toLowerCase()) return false;
          const profCond = (where.profile as { is?: { studentNumber?: { equals?: string } } } | undefined)?.is;
          if (profCond?.studentNumber?.equals) {
            const prof = Array.from(hoistedState.profiles.values()).find((p) => p.userId === u.id);
            if (!prof || String(prof.studentNumber ?? '').toLowerCase() !== profCond.studentNumber.equals.toLowerCase()) {
              return false;
            }
          }
          return true;
        }).map((u) => ({
          ...u,
          profile: Array.from(hoistedState.profiles.values()).find((p) => p.userId === u.id) ?? null,
          accounts: Array.from(hoistedState.accounts.values()).filter((a) => a.userId === u.id && a.provider === 'ilab-x'),
        }));
        if (typeof take === 'number') list = list.slice(0, take);
        return list;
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
          authTrack: data.authTrack ?? 'LOCAL_CREDENTIALS',
          schoolId: data.schoolId ?? null,
          loginName: data.loginName ?? null,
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
      findFirst: vi.fn(async ({ where }: { where: { studentNumber?: string; userId?: string; user?: { is?: { schoolId?: string } } } }) => {
        return Array.from(hoistedState.profiles.values()).find((p) => {
          if (where.studentNumber && p.studentNumber !== where.studentNumber) return false;
          if (where.userId && p.userId !== where.userId) return false;
          if (where.user?.is?.schoolId) {
            const owner = hoistedState.users.get(String(p.userId));
            if (!owner || owner.schoolId !== where.user.is.schoolId) return false;
          }
          return Boolean(where.studentNumber || where.userId);
        }) ?? null;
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
      findMany: vi.fn(async ({ where, orderBy, take }: { where?: Record<string, unknown>; orderBy?: Array<Record<string, 'asc' | 'desc'>>; take?: number }) => {
        let matches = Array.from(hoistedState.ilabRuns.values()).filter((r) => {
          if (!where) return true;
          if (where.userId && r.userId !== where.userId) return false;
          if (where.vesselId && r.vesselId !== where.vesselId) return false;
          if (where.status !== undefined && r.status !== where.status) return false;
          const appCond = where.appId as string | { not?: string } | undefined;
          if (typeof appCond === 'string' && r.appId !== appCond) return false;
          if (appCond && typeof appCond === 'object' && appCond.not !== undefined && r.appId === appCond.not) return false;
          if (where.ilabUsername && r.ilabUsername !== where.ilabUsername) return false;
          if (where.reportId !== undefined && r.reportId !== where.reportId) return false;
          const accessCond = where.accessToken as { not?: string } | undefined;
          if (accessCond?.not !== undefined && r.accessToken === accessCond.not) return false;
          const expiresCond = where.tokenExpiresAt as { gt?: Date } | undefined;
          if (expiresCond?.gt && (!(r.tokenExpiresAt instanceof Date) || r.tokenExpiresAt.getTime() <= expiresCond.gt.getTime())) return false;
          const uploadCond = where.uploadStatus as string | { not?: string } | undefined;
          if (typeof uploadCond === 'string' && r.uploadStatus !== uploadCond) return false;
          if (uploadCond && typeof uploadCond === 'object' && uploadCond.not && r.uploadStatus === uploadCond.not) return false;
          if (Array.isArray(where.OR)) {
            return where.OR.some((clause: Record<string, unknown>) => {
              const clauseUploadNot = (clause.uploadStatus as { not?: string } | undefined)?.not;
              if (clauseUploadNot !== undefined && r.uploadStatus === clauseUploadNot) return false;
              if (clause.originId !== undefined && r.originId === clause.originId) return true;
              if (clause.accessToken !== undefined && r.accessToken === clause.accessToken) return true;
              if (clause.reportId === null && (r.reportId === null || r.reportId === undefined)) return true;
              if (clause.report && typeof clause.report === 'object') {
                const rep = r.reportId ? hoistedState.reports.get(String(r.reportId)) : null;
                if (rep && rep.status === (clause.report as { status?: string }).status) return true;
              }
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
        if (typeof take === 'number') matches = matches.slice(0, take);
        return matches;
      }),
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
          const idIn = (where.id as { in?: string[] } | undefined)?.in;
          if (idIn && !idIn.includes(String(run.id))) continue;
          if (where.originId && run.originId !== where.originId) continue;
          if (where.appId && run.appId !== where.appId) continue;
          if (where.ilabUsername && run.ilabUsername !== where.ilabUsername) continue;
          if (where.status !== undefined && run.status !== where.status) continue;
          if (typeof where.uploadStatus === 'string' && run.uploadStatus !== where.uploadStatus) continue;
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
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return Array.from(hoistedState.reports.values()).filter((r) => {
          if (!where) return true;
          const stIn = (where.status as { in?: string[] } | undefined)?.in;
          if (stIn && !stIn.includes(String(r.status))) return false;
          const htmlNot = (where.reportHtml as { not?: string } | undefined)?.not;
          if (htmlNot !== undefined && r.reportHtml === htmlNot) return false;
          return true;
        });
      }),
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        return Array.from(hoistedState.reports.values()).find((r) => {
          const stNot = (where.status as { not?: string } | undefined)?.not;
          return (!where.userId || r.userId === where.userId)
            && (!where.experimentKey || r.experimentKey === where.experimentKey)
            && (!where.clientRef || r.clientRef === where.clientRef)
            && (stNot === undefined || r.status !== stNot);
        }) ?? null;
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

import { emptyAiLedger, buildAiData, isAiUsageLedger } from '@/features/ilab/ai-data';
import {
  ACCOUNT_SOURCE_ILAB,
  applyIlabNextAuthSessionCookie,
  ensureIlabPlatformUser,
} from '@/features/ilab/adapters/ilab-account-service';
import {
  rescueFailedCourseIlabUploads,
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
    state.schools.clear();
    state.users.clear();
    state.profiles.clear();
    state.accounts.clear();
    state.ilabIdentityLinks.clear();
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
      displayName: '实验空间同学', accessToken: 'test-token', issuedAtMs: Date.now(), expiresAtMs: null, bypass: false };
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
        user: { id: 'user-1', email: 'mj@example.com', name: '张敏', role: 'STUDENT', accountSource: ACCOUNT_SOURCE_ILAB },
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
      status: 2, runStartTimeMs: now - 90_000, nowMs: now, ledger: emptyAiLedger(),
      steps: [{
        seq: 1, title: '[邮轮] 认识吊舱与减摇鳍', startTime: now - 90_000, endTime: now - 30_000,
        timeUsed: 60, expectTime: 60, earnedPoints: 3, maxPoints: 3, repeatCount: 1,
        evaluation: '已完成', scoringModel: '预测+仿真采样+因果解释', remarks: '完成第 1 步',
      }] });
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

  it('does not preempt a valid long-lived token with a newer short-lived cross-vessel token, and persists refresh issuance time', async () => {
    const now = Date.now();
    const startMs = now - 3 * 3600_000;
    const validRunExp = new Date(now + 12 * 3600_000);
    const shortNewExp = new Date(now + 23 * 3600_000);
    const shortNewIssued = now - 30_000;
    state.ilabRuns.set('run-other-short', {
      id: 'run-other-short',
      originId: 'vcrz_short_new',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '测试',
      accessToken: 'short-age-cross-vessel-tok',
      tokenExpiresAt: shortNewExp,
      startTimeMs: BigInt(shortNewIssued),
      status: 2,
      uploadStatus: 'pending',
      stepDrafts: { courseState: { tokenIssuedAtMs: shortNewIssued, tokenTimingExpiresAtMs: shortNewExp.getTime() } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now),
    });
    const run = {
      id: 'run-valid-own',
      originId: 'dds_valid_own',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '测试',
      accessToken: 'own-valid-tok',
      tokenExpiresAt: validRunExp,
      startTimeMs: BigInt(startMs),
      status: 2,
      uploadStatus: 'pending',
      stepDrafts: { courseState: { tokenIssuedAtMs: startMs - 60_000, tokenTimingExpiresAtMs: validRunExp.getTime() } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now - 60_000),
    };
    state.ilabRuns.set(run.id, run);
    const upload = buildIlabUploadBody({
      username: 'ilab_u1', appId: 'app-test-1', originId: run.originId,
      childProjectTitle: '055驱逐舰', status: 1, runStartTimeMs: startMs, nowMs: now,
      steps: Array.from({ length: 10 }, (_, idx) => ({
        seq: idx + 1, title: `步${idx + 1}`, startTime: startMs + idx * 5000,
        endTime: startMs + idx * 5000 + 4000, timeUsed: 4, expectTime: 60,
        earnedPoints: 10, maxPoints: 10, repeatCount: 1, evaluation: 'ok', scoringModel: 'm', remarks: 'ok',
      })),
      ledger: emptyAiLedger(),
    });
    const usedScoreTokens: string[] = [];
    const scoreFetcher = vi.fn<typeof fetch>(async (url) => {
      usedScoreTokens.push(new URL(String(url)).searchParams.get('access_token') ?? '');
      return Response.json({ code: 0 });
    });
    const reportFetcher = vi.fn<typeof fetch>(async () => Response.json({ code: 0 }));
    await uploadWithAutoRefresh({
      run, config: ilabConfig(), upload, reportFilename: 'r.html', reportTitle: 't', reportHtml: '<p>ok</p>',
      scoreFetcher, reportFetcher,
    });
    expect(usedScoreTokens).toEqual(['own-valid-tok']);

    // 当令牌实际过期触发刷新且上游不返回 create_time 时，保留原上游签发时间以避免误压缩真实历史耗时；
    // 仅在上游显式返回 code=8（非法实验开始时间）时才回退启用本次刷新时刻作为下界并重排。
    const originalIssuedAtMs = startMs - 60_000;
    const expiredTokenAt = new Date(now - 5000);
    const expiredRun = {
      ...run,
      id: 'run-expired',
      originId: 'dds_exp_1',
      accessToken: 'expired-tok',
      tokenExpiresAt: expiredTokenAt,
      stepDrafts: {
        courseState: {
          tokenIssuedAtMs: originalIssuedAtMs,
          tokenTimingExpiresAtMs: expiredTokenAt.getTime(),
        },
      },
    };
    state.ilabRuns.set(expiredRun.id, expiredRun);
    state.ilabRuns.delete('run-valid-own');
    state.ilabRuns.delete('run-other-short');
    const refreshedExpMs = now + 2 * 3600_000;
    const outcome = await uploadWithAutoRefresh({
      run: expiredRun, config: ilabConfig(), upload: { ...upload, originId: 'dds_exp_1' },
      reportFilename: 'r.html', reportTitle: 't', reportHtml: '<p>ok</p>',
      scoreFetcher, reportFetcher,
      refreshFetcher: vi.fn<typeof fetch>(async () => Response.json({
        code: 0, access_token: 'brand-new-refreshed', expires_time: refreshedExpMs,
      })),
    });
    const persisted = state.ilabRuns.get('run-expired')?.stepDrafts as {
      courseState?: { tokenIssuedAtMs?: number; tokenTimingExpiresAtMs?: number };
    };
    expect(persisted.courseState?.tokenTimingExpiresAtMs).toBe(refreshedExpMs);
    expect(persisted.courseState?.tokenIssuedAtMs).toBe(originalIssuedAtMs);
    expect(outcome.refreshedGrant?.upstreamCreatedAtMs).toBe(originalIssuedAtMs);

    // 若原记录缺少可信签发时间且上游不返回 create_time，续期不伪造刷新时刻。
    state.ilabRuns.delete('run-expired');
    const noMetaRun = {
      ...expiredRun,
      id: 'run-no-meta',
      originId: 'dds_no_meta',
      stepDrafts: {},
      uploadStatus: 'pending',
    };
    state.ilabRuns.set(noMetaRun.id, noMetaRun);
    const noMetaOutcome = await uploadWithAutoRefresh({
      run: noMetaRun, config: ilabConfig(), upload: { ...upload, originId: 'dds_no_meta' },
      reportFilename: 'r.html', reportTitle: 't', reportHtml: '<p>ok</p>',
      scoreFetcher, reportFetcher,
      refreshFetcher: vi.fn<typeof fetch>(async () => Response.json({
        code: 0, access_token: 'brand-new-no-meta-tok', expires_time: refreshedExpMs,
      })),
    });
    expect(noMetaOutcome.refreshedGrant?.upstreamCreatedAtMs).toBeNull();
    expect(state.ilabRuns.get('run-no-meta')?.stepDrafts).toEqual({});

    // 若上游实测返回 code=8（非法实验开始时间），则自动激活已发生的刷新时刻作为签发下界并重排重试。
    const code8Run = { ...expiredRun, id: 'run-code8-refresh', originId: 'dds_code8_refresh', uploadStatus: 'pending' };
    state.ilabRuns.set(code8Run.id, code8Run);
    const code8Calls: number[] = [];
    const code8ScoreFetcher = vi.fn<typeof fetch>(async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { startTime?: number };
      code8Calls.push(Number(body.startTime ?? 0));
      if (code8Calls.length === 1) {
        return Response.json({ code: 8, msg: '数据错误：非法实验开始时间' });
      }
      return Response.json({ code: 0 });
    });
    const code8RefreshFetcher = vi.fn<typeof fetch>(async () => Response.json({
      code: 0, access_token: 'brand-new-code8-tok', expires_time: refreshedExpMs,
    }));
    const beforeCode8Refresh = Date.now();
    const code8Outcome = await uploadWithAutoRefresh({
      run: code8Run, config: ilabConfig(), upload: { ...upload, originId: 'dds_code8_refresh' },
      reportFilename: 'r.html', reportTitle: 't', reportHtml: '<p>ok</p>',
      prepareScoreUpload: (_exp, grant) => (
        grant?.upstreamCreatedAtMs && grant.upstreamCreatedAtMs > originalIssuedAtMs
          ? { ...upload, originId: 'dds_code8_refresh', startTime: grant.upstreamCreatedAtMs + 1000 }
          : { ...upload, originId: 'dds_code8_refresh' }
      ),
      scoreFetcher: code8ScoreFetcher,
      reportFetcher,
      refreshFetcher: code8RefreshFetcher,
    });
    expect(code8RefreshFetcher).toHaveBeenCalledTimes(1);
    expect(code8Calls[0]).toBe(upload.startTime);
    expect(code8Calls[1]).toBeGreaterThanOrEqual(beforeCode8Refresh + 1000);
    expect(code8Outcome.refreshedGrant?.upstreamCreatedAtMs).toBeGreaterThanOrEqual(beforeCode8Refresh);
  });

  it('skips attachment upload for partial progress and converges code=6 cap reached on status=1 report upload', async () => {
    const startMs = Date.now() - 180_000;
    state.ilabRuns.set('run-no-att', {
      id: 'run-no-att', originId: 'dds_no_att', userId: 'user-1', reportId: null,
      vesselId: 'destroyer-055', experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1', ilabUsername: 'ilab_u1', displayName: '测试',
      accessToken: 'valid-token', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 0, uploadStatus: 'pending',
      stepDrafts: { activeSeq: 2, bySeq: {}, courseState: { reportClientRef: 'ref-no-att' } },
      aiLedger: emptyAiLedger(), reportHtml: null, updatedAt: new Date(),
    });
    state.attempts.push({
      id: 'att-no-att-1', userId: 'user-1', experimentKey: 'destroyer:ref-no-att',
      stepKey: 'destroyer-step-1', attemptSeq: 1, status: 'submitted', selectedFinalAt: null,
      explanation: 'done', createdAt: new Date(startMs + 30_000), updatedAt: new Date(startMs + 30_000),
    });
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => {
      calls.push(String(url));
      return Response.json({ code: 0 });
    }));
    const partial = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer', actorUserId: 'user-1', originId: 'dds_no_att', reportClientRef: 'ref-no-att',
    });
    expect(partial.uploaded).toBe(true);
    expect(calls.some((u) => u.includes('data_upload'))).toBe(true);
    expect(calls.some((u) => u.includes('attachment_upload'))).toBe(false);

    // 正式完成（status=1）遇到实验空间报告数量上限 code=6 时收敛为 uploaded + capReached。
    const repId = 'rep-cap-1';
    state.reports.set(repId, {
      id: repId, userId: 'user-1', clientRef: 'ref-cap-1', experimentKey: 'destroyer',
      experimentVersion: 'seven-vessel-2026.11.14', title: '055驱逐舰', status: 'submitted',
      score: 100, reportHtml: '<p>final</p>', rubric: null, updatedAt: new Date(),
    });
    state.ilabRuns.set('run-cap-1', {
      id: 'run-cap-1', originId: 'dds_cap_1', userId: 'user-1', reportId: repId,
      vesselId: 'destroyer-055', experimentVersion: 'seven-vessel-2026.11.14',
      appId: 'app-test-1', ilabUsername: 'ilab_u1', displayName: '测试',
      accessToken: 'valid-token', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 84, uploadStatus: 'score-uploaded',
      stepDrafts: { courseState: { reportClientRef: 'ref-cap-1' } },
      aiLedger: emptyAiLedger(), reportHtml: '<p>old</p>', updatedAt: new Date(),
    });
    for (let seq = 1; seq <= 20; seq += 1) {
      state.attempts.push({
        id: `att-cap-${seq}`, userId: 'user-1', experimentKey: 'destroyer:ref-cap-1',
        stepKey: `destroyer-step-${seq}`, attemptSeq: 1, status: 'submitted', selectedFinalAt: null,
        explanation: 'ok', createdAt: new Date(startMs + seq * 5_000), updatedAt: new Date(startMs + seq * 5_000),
      });
    }
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => (
      String(url).includes('attachment_upload')
        ? Response.json({ code: 6, msg: '非法操作：实验报告数量已达上限（最多10个）' })
        : Response.json({ code: 0 })
    )));
    const capOutcome = await uploadCourseReportToIlab({
      reportId: repId, actorUserId: 'user-1', originId: 'dds_cap_1',
    });
    expect(capOutcome.uploaded).toBe(true);
    expect(state.ilabRuns.get('run-cap-1')).toMatchObject({
      status: 1, uploadStatus: 'uploaded', score: 100,
      attachmentResult: expect.objectContaining({ code: 6, capReached: true }),
    });
  });

  it('rescueFailedCourseIlabUploads supports dryRun, skips superseded runs, rescues failed reports, and resets draft failed runs', async () => {
    const startMs = Date.now() - 3600_000;
    state.ilabRuns.set('run-already-ok', {
      id: 'run-already-ok', originId: 'dds_ok', userId: 'u-dup', reportId: 'rep-ok',
      vesselId: 'destroyer-055', appId: '110382', ilabUsername: 'dup_user', displayName: 'A',
      accessToken: 'tok-ok', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 1, score: 100, uploadStatus: 'uploaded', stepDrafts: {}, aiLedger: emptyAiLedger(), updatedAt: new Date(),
    });
    state.reports.set('rep-dup-fail', {
      id: 'rep-dup-fail', userId: 'u-dup', clientRef: 'ref-dup-fail', experimentKey: 'destroyer',
      experimentVersion: 'seven-vessel-2026.11.14', title: '055', status: 'submitted',
      score: 100, reportHtml: '<p>dup</p>', rubric: null, updatedAt: new Date(),
    });
    state.ilabRuns.set('run-dup-fail', {
      id: 'run-dup-fail', originId: 'dds_dup_fail', userId: 'u-dup', reportId: 'rep-dup-fail',
      vesselId: 'destroyer-055', appId: '110382', ilabUsername: 'dup_user', displayName: 'A',
      accessToken: 'tok-dup', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 100, uploadStatus: 'failed', stepDrafts: { courseState: { reportClientRef: 'ref-dup-fail' } },
      aiLedger: emptyAiLedger(), updatedAt: new Date(),
    });
    state.reports.set('rep-rescue', {
      id: 'rep-rescue', userId: 'u-r', clientRef: 'ref-rescue', experimentKey: 'destroyer',
      experimentVersion: 'seven-vessel-2026.11.14', title: '055', status: 'submitted',
      score: 100, reportHtml: '<p>rescue</p>', rubric: null, updatedAt: new Date(),
    });
    state.ilabRuns.set('run-rescue', {
      id: 'run-rescue', originId: 'dds_rescue', userId: 'u-r', reportId: 'rep-rescue',
      vesselId: 'destroyer-055', appId: '110382', ilabUsername: 'rescue_user', displayName: 'B',
      accessToken: 'tok-r', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 100, uploadStatus: 'failed',
      stepDrafts: { courseState: { reportClientRef: 'ref-rescue', lastPartialUpload: { score: 43 } } },
      aiLedger: emptyAiLedger(), updatedAt: new Date(),
    });
    for (let seq = 1; seq <= 20; seq += 1) {
      state.attempts.push({
        id: `att-r-${seq}`, userId: 'u-r', experimentKey: 'destroyer:ref-rescue',
        stepKey: `destroyer-step-${seq}`, attemptSeq: 1, status: 'submitted', selectedFinalAt: null,
        explanation: 'ok', createdAt: new Date(startMs + seq * 30_000), updatedAt: new Date(startMs + seq * 30_000),
      });
    }
    state.ilabRuns.set('run-draft-failed', {
      id: 'run-draft-failed', originId: 'vdrg_draft', userId: 'u-d', reportId: null,
      vesselId: 'fleet-dredger-tianjing', appId: '110382', ilabUsername: 'draft_user', displayName: 'C',
      accessToken: 'tok-d', tokenExpiresAt: new Date(Date.now() - 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 6, uploadStatus: 'failed', stepDrafts: {}, aiLedger: emptyAiLedger(), updatedAt: new Date(),
    });

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code: 0 })));
    const dry = await rescueFailedCourseIlabUploads({ dryRun: true });
    expect(dry.skippedSuperseded).toBe(1);
    expect(dry.resetDraftFailedRuns).toBe(1);
    expect(dry.items.find((item) => item.originId === 'dds_rescue')?.action).toBe('would-rescue');
    expect(globalThis.fetch).not.toHaveBeenCalled();

    const applied = await rescueFailedCourseIlabUploads({ dryRun: false });
    expect(applied.rescued).toBe(1);
    expect(applied.skippedSuperseded).toBe(1);
    expect(applied.resetDraftFailedRuns).toBe(1);
    expect(state.ilabRuns.get('run-rescue')).toMatchObject({ status: 1, uploadStatus: 'uploaded', score: 100 });
    expect(state.ilabRuns.get('run-draft-failed')).toMatchObject({ status: 2, uploadStatus: 'pending' });
  });

  it('refreshes authoritatively on code=8 invalid start time when stored issuance metadata mismatches', async () => {
    const now = Date.now();
    const startMs = now - 2 * 3600_000;
    const mismatchedExp = new Date(now + 12 * 3600_000);
    const run = {
      id: 'run-code8-mismatch',
      originId: 'dds_code8_mismatch',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '测试',
      accessToken: 'stale-meta-tok',
      tokenExpiresAt: mismatchedExp,
      startTimeMs: BigInt(startMs),
      status: 2,
      uploadStatus: 'failed',
      stepDrafts: {
        courseState: {
          tokenIssuedAtMs: startMs - 3600_000,
          tokenTimingExpiresAtMs: mismatchedExp.getTime() - 3600_000,
        },
      },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now - 60_000),
    };
    state.ilabRuns.set(run.id, run);
    const baseUpload = buildIlabUploadBody({
      username: 'ilab_u1', appId: 'app-test-1', originId: run.originId,
      childProjectTitle: '055驱逐舰', status: 1, runStartTimeMs: startMs, nowMs: now,
      steps: Array.from({ length: 10 }, (_, idx) => ({
        seq: idx + 1, title: `步${idx + 1}`, startTime: startMs + idx * 5000,
        endTime: startMs + idx * 5000 + 4000, timeUsed: 4, expectTime: 60,
        earnedPoints: 10, maxPoints: 10, repeatCount: 1, evaluation: 'ok', scoringModel: 'm', remarks: 'ok',
      })),
      ledger: emptyAiLedger(),
    });
    const refreshedIssuedAt = now - 60_000;
    const refreshedExpiresAt = now + 24 * 3600_000;
    const scoreCalls: Array<{ token: string; startTime: number }> = [];
    const scoreFetcher = vi.fn<typeof fetch>(async (url, init) => {
      const token = new URL(String(url)).searchParams.get('access_token') ?? '';
      const body = JSON.parse(String(init?.body ?? '{}')) as { startTime?: number };
      scoreCalls.push({ token, startTime: Number(body.startTime ?? 0) });
      if (token === 'stale-meta-tok') {
        return Response.json({ code: 8, msg: '数据错误：非法实验开始时间' });
      }
      return Response.json({ code: 0 });
    });
    const refreshFetcher = vi.fn<typeof fetch>(async () => Response.json({
      code: 0,
      access_token: 'authoritative-refreshed-tok',
      create_time: refreshedIssuedAt,
      expires_time: refreshedExpiresAt,
    }));
    const reportFetcher = vi.fn<typeof fetch>(async () => Response.json({ code: 0 }));

    await uploadWithAutoRefresh({
      run,
      config: ilabConfig(),
      upload: baseUpload,
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<p>ok</p>',
      forceReupload: true,
      prepareScoreUpload: (_exp, refreshedGrant) => {
        if (refreshedGrant?.upstreamCreatedAtMs) {
          return { ...baseUpload, startTime: refreshedGrant.upstreamCreatedAtMs + 1000 };
        }
        return baseUpload;
      },
      scoreFetcher,
      reportFetcher,
      refreshFetcher,
    });

    expect(refreshFetcher).toHaveBeenCalledTimes(1);
    expect(scoreCalls).toEqual([
      { token: 'stale-meta-tok', startTime: baseUpload.startTime },
      { token: 'authoritative-refreshed-tok', startTime: refreshedIssuedAt + 1000 },
    ]);
    const persisted = state.ilabRuns.get(run.id)?.stepDrafts as {
      courseState?: { tokenIssuedAtMs?: number; tokenTimingExpiresAtMs?: number };
    };
    expect(persisted.courseState?.tokenIssuedAtMs).toBe(refreshedIssuedAt);
    expect(persisted.courseState?.tokenTimingExpiresAtMs).toBe(refreshedExpiresAt);
    expect(state.ilabRuns.get(run.id)?.uploadStatus).toBe('uploaded');
  });

  it('converges status=1 score-uploaded run with prior code=6 cap error when token expired and refresh fails', async () => {
    const now = Date.now();
    const startMs = now - 48 * 3600_000;
    const run = {
      id: 'run-prior-cap',
      originId: 'dds_prior_cap',
      userId: 'user-1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_u1',
      displayName: '测试',
      accessToken: 'expired-cap-tok',
      tokenExpiresAt: new Date(now - 24 * 3600_000),
      startTimeMs: BigInt(startMs),
      status: 1,
      score: 100,
      uploadStatus: 'score-uploaded',
      uploadResult: { code: 0 },
      attachmentResult: { code: 6, msg: '非法操作：实验报告数量已达上限（最多10个）', error: '非法操作：实验报告数量已达上限（最多10个）' },
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: '<p>old</p>',
      updatedAt: new Date(now - 24 * 3600_000),
    };
    state.ilabRuns.set(run.id, run);
    const upload = buildIlabUploadBody({
      username: 'ilab_u1', appId: 'app-test-1', originId: run.originId,
      childProjectTitle: '055驱逐舰', status: 1, runStartTimeMs: startMs, nowMs: now,
      steps: Array.from({ length: 10 }, (_, idx) => ({
        seq: idx + 1, title: `步${idx + 1}`, startTime: startMs + idx * 5000,
        endTime: startMs + idx * 5000 + 4000, timeUsed: 4, expectTime: 60,
        earnedPoints: 10, maxPoints: 10, repeatCount: 1, evaluation: 'ok', scoringModel: 'm', remarks: 'ok',
      })),
      ledger: emptyAiLedger(),
    });
    const refreshFetcher = vi.fn<typeof fetch>(async () => Response.json({ code: 2, msg: 'access_token已失效' }));
    const reportFetcher = vi.fn<typeof fetch>(async () => Response.json({ code: 2, msg: 'access_token超时' }));

    await uploadWithAutoRefresh({
      run,
      config: ilabConfig(),
      upload,
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<p>final</p>',
      refreshFetcher,
      reportFetcher,
    });

    expect(state.ilabRuns.get(run.id)).toMatchObject({
      status: 1,
      score: 100,
      uploadStatus: 'uploaded',
      attachmentResult: {
        code: 6,
        msg: '非法操作：实验报告数量已达上限（最多10个）',
        capReached: true,
      },
    });
  });

  it('blocks zero-step partial uploads locally without calling iLab data_upload', async () => {
    const startMs = Date.now() - 120_000;
    state.ilabRuns.set('run-zero-step-partial', {
      id: 'run-zero-step-partial', originId: 'vlng_zero_step_1', userId: 'user-zero', reportId: null,
      vesselId: 'fleet-lng-changheng', experimentVersion: 'seven-vessel-2026.11.14',
      appId: '110382', ilabUsername: 'mj_zero', displayName: '张宇',
      accessToken: 'valid-token', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 0, uploadStatus: 'pending',
      stepDrafts: { activeSeq: 1, bySeq: {}, courseState: { reportClientRef: 'ref-zero-1' } },
      aiLedger: emptyAiLedger(), reportHtml: null, updatedAt: new Date(),
    });
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const outcome = await uploadPartialCourseProgressToIlab({
      courseKey: 'lng', actorUserId: 'user-zero', originId: 'vlng_zero_step_1', reportClientRef: 'ref-zero-1',
    });

    expect(outcome.uploaded).toBe(false);
    expect(outcome.uploadedStepCount).toBe(0);
    expect(outcome.message).toContain('第 1 步');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('allows optional teacher finalization to overwrite uploaded provisional score, and preserves uploaded status on token expiry', async () => {
    const startMs = Date.now() - 2 * 3600_000;
    const finalizedSteps = Array.from({ length: 20 }, (_, idx) => {
      const limits = vesselCourseStepReviewLimits('destroyer', idx + 1);
      return {
        stepSequence: idx + 1,
        attemptId: `att-fin-${idx + 1}`,
        prediction: limits.prediction,
        operation: limits.operation,
        performance: 0,
        interpretation: limits.interpretation,
        feedback: `第 ${idx + 1} 步教师评语`,
      };
    });
    const finalScore = summarizeVesselReview(finalizedSteps).finalScore!;
    expect(finalScore).toBeLessThan(100);

    for (let seq = 1; seq <= 20; seq += 1) {
      state.attempts.push({
        id: `att-fin-${seq}`, userId: 'u-fin', experimentKey: 'destroyer:ref-fin',
        stepKey: `destroyer-step-${seq}`, attemptSeq: 1, status: 'submitted', selectedFinalAt: null,
        explanation: '证据完整', createdAt: new Date(startMs + seq * 180_000), updatedAt: new Date(startMs + seq * 180_000),
      });
    }

    const repId = 'rep-fin-1';
    state.reports.set(repId, {
      id: repId, userId: 'u-fin', clientRef: 'ref-fin', experimentKey: 'destroyer',
      experimentVersion: 'seven-vessel-2026.11.14', title: '055型驱逐舰航向控制', status: 'submitted',
      revision: 1, score: 100, reportHtml: '<html><body><span class="meta-pill">实验总评成绩 100 / 100 分</span></body></html>',
      rubric: null, updatedAt: new Date(),
    });
    state.ilabRuns.set('run-fin-1', {
      id: 'run-fin-1', originId: 'dds_fin_1', userId: 'u-fin', reportId: repId,
      vesselId: 'destroyer-055', experimentVersion: 'seven-vessel-2026.11.14',
      appId: '110382', ilabUsername: 'mj_fin', displayName: '李明',
      accessToken: 'tok-fin-valid', tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs), createdAt: new Date(startMs),
      status: 2, score: 0, uploadStatus: 'pending', uploadResult: null,
      stepDrafts: { courseState: { reportClientRef: 'ref-fin' } },
      aiLedger: emptyAiLedger(), reportHtml: null, updatedAt: new Date(),
    });

    const sentScores: Array<{ originId: string; score: number }> = [];
    const sentAttachments: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const target = String(url);
      if (target.includes('data_upload')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { originId: string; score: number };
        sentScores.push({ originId: body.originId, score: body.score });
      } else if (target.includes('attachment_upload')) {
        sentAttachments.push(String(init?.body ?? ''));
      }
      return Response.json({ code: 0 });
    }));

    // 1. 学生第 20 步提交后立即回传初评成绩（教师未终审时即生效）。
    const provisionalOutcome = await uploadCourseReportToIlab({
      reportId: repId, actorUserId: 'u-fin', originId: 'dds_fin_1',
    });
    expect(provisionalOutcome.uploaded).toBe(true);
    expect(provisionalOutcome.score).toBe(100);
    expect(provisionalOutcome.message).toContain('即为最终成绩');
    expect(state.ilabRuns.get('run-fin-1')).toMatchObject({
      status: 1, uploadStatus: 'uploaded', score: 100,
      uploadResult: { code: 0, stage: 'provisional' },
    });

    // 2. 教师执行终审（分数变更）后覆盖回传至同一 originId。
    state.reports.set(repId, {
      ...state.reports.get(repId)!,
      status: 'finalized',
      revision: 2,
      score: finalScore,
      finalizedAt: new Date(),
      rubric: { steps: finalizedSteps },
      reportHtml: `<html><body><span class="meta-pill">最终总评成绩 ${finalScore} / 100 分</span><section>教师最终评价</section></body></html>`,
    });
    const finalizedOutcome = await uploadCourseReportToIlab({
      reportId: repId, actorUserId: 'u-fin', allowTeacherFinalize: true,
    });
    expect(finalizedOutcome.uploaded).toBe(true);
    expect(finalizedOutcome.score).toBe(finalScore);
    expect(sentScores).toEqual([
      { originId: 'dds_fin_1', score: 100 },
      { originId: 'dds_fin_1', score: finalScore },
    ]);
    expect(sentAttachments.at(-1)).toContain('教师最终评价');
    expect(state.ilabRuns.get('run-fin-1')).toMatchObject({
      status: 1, uploadStatus: 'uploaded', score: finalScore,
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 2 },
    });

    // 3. 若后续终审修订同步时外部 token 彻底失效，不得降级 uploadStatus='uploaded'，应保留原成绩并标记 finalizedSyncPending。
    state.reports.set(repId, {
      ...state.reports.get(repId)!,
      revision: 3,
      reportHtml: `<html><body><span class="meta-pill">最终总评成绩 ${finalScore} / 100 分</span><section>修订评语</section></body></html>`,
    });
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => (
      String(url).includes('token/refresh')
        ? Response.json({ code: 2, msg: 'expired' })
        : Response.json({ code: 2, msg: 'access_token超时' })
    )));
    const failedOverwrite = await uploadCourseReportToIlab({
      reportId: repId, actorUserId: 'u-fin', allowTeacherFinalize: true,
    });
    expect(failedOverwrite.uploaded).toBe(false);
    expect(failedOverwrite.retryableUpload).toBe(true);
    expect(failedOverwrite.message).toContain('仍保留此前已回传的有效成绩');
    expect(state.ilabRuns.get('run-fin-1')).toMatchObject({
      status: 1,
      uploadStatus: 'uploaded',
      score: finalScore,
      uploadResult: expect.objectContaining({ finalizedSyncPending: true, finalizedTargetScore: finalScore }),
    });

    // 4. Kimi Round 1 P2 regression: 终审成绩覆盖成功、报告附件覆盖失败时，必须保留 uploaded 与 finalizedSyncPending。
    let scoreHits = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes('data_upload')) {
        scoreHits += 1;
        return Response.json({ code: 0 });
      }
      if (target.includes('attachment_upload')) {
        return Response.json({ code: 500, msg: 'attachment failed' });
      }
      return Response.json({ code: 0 });
    }));
    const partialOverwriteFail = await uploadCourseReportToIlab({
      reportId: repId, actorUserId: 'u-fin', allowTeacherFinalize: true,
    });
    expect(scoreHits).toBe(1);
    expect(partialOverwriteFail.uploaded).toBe(false);
    expect(state.ilabRuns.get('run-fin-1')).toMatchObject({
      status: 1,
      uploadStatus: 'uploaded',
      score: finalScore,
      uploadResult: expect.objectContaining({ finalizedSyncPending: true, finalizedTargetScore: finalScore }),
    });

    // 5. Codex Round 1 P2 regression: rescueFailedCourseIlabUploads 不得把当前唯一待补传的终审记录误判为 skipped-superseded。
    const { rescueFailedCourseIlabUploads } = await import('../adapters/ilab-course-upload');
    const rescueDryRun = await rescueFailedCourseIlabUploads({ dryRun: true });
    const selfItem = rescueDryRun.items.find((item) => item.reportId === repId);
    expect(selfItem).toMatchObject({
      originId: 'dds_fin_1',
      supersededByUploadedRun: false,
      action: 'would-rescue',
    });
  });

  it('preserves concurrently saved step drafts when code=8 fallback activates refresh floor (Codex Round 1 P1)', async () => {
    const now = Date.now();
    const run = {
      id: 'run-r1-concurrent',
      userId: 'u-r1',
      appId: '110382',
      ilabUsername: 'stu_r1',
      displayName: '并发测试同学',
      vesselId: 'destroyer-055',
      experimentVersion: 'v1',
      originId: 'dds_r1_concurrent',
      accessToken: 'tok-r1-old',
      tokenExpiresAt: new Date(now + 10 * 60_000),
      startTimeMs: BigInt(now - 600_000),
      endTimeMs: null,
      timeUsedSeconds: null,
      score: null,
      status: 2,
      uploadStatus: 'pending',
      reportId: null,
      reportHtml: null,
      stepDrafts: {
        'step-01': { savedAt: now - 300_000 },
        courseState: { tokenIssuedAtMs: now - 10 * 60_000, tokenTimingExpiresAtMs: now + 10 * 60_000 },
      },
      uploadResult: null,
      attachmentResult: null,
      createdAt: new Date(now - 600_000),
      updatedAt: new Date(now - 10_000),
    };
    state.ilabRuns.set(run.id, run);
    state.accounts.set('ilab-x:110382:stu_r1', {
      id: 'acc-r1',
      userId: 'u-r1',
      provider: 'ilab-x',
      providerAccountId: '110382:stu_r1',
      access_token: 'tok-r1-orig',
    });

    const { safeUploadWithAutoRefresh } = await import('../session-shared');
    let scoreCalls = 0;
    const baseUpload = {
      originId: run.originId,
      username: run.ilabUsername,
      title: 't',
      childProjectTitle: 't',
      status: 1 as const,
      score: 90,
      startTime: now - 600_000,
      endTime: now - 1000,
      timeUsed: 599,
      appid: '110382',
      steps: [{ seq: 1, title: 's1', startTime: now - 600_000, endTime: now - 1000, timeUsed: 599, expectTime: 180, maxScore: 5, score: 5, repeatCount: 1, evaluation: 'ok', scoringModel: 'm', remarks: '' }],
      ai_data: buildAiData(emptyAiLedger()),
    };
    const result = await safeUploadWithAutoRefresh({
      run: run as never,
      config: { appId: '110382', secret: 'sec', baseUrl: 'https://ilab.example', devBypass: false },
      upload: baseUpload,
      prepareScoreUpload: (_expiresAt, grant) => {
        const floor = grant?.upstreamCreatedAtMs ?? now - 600_000;
        return {
          ...baseUpload,
          startTime: floor,
          endTime: floor + 60_000,
          timeUsed: 60,
          steps: [{ seq: 1, title: 's1', startTime: floor, endTime: floor + 60_000, timeUsed: 60, expectTime: 180, maxScore: 5, score: 5, repeatCount: 1, evaluation: 'ok', scoringModel: 'm', remarks: '' }],
        };
      },
      reportFilename: 'r.html',
      reportTitle: 'r',
      reportHtml: '<html></html>',
      refreshFetcher: vi.fn(async () => Response.json({
        code: 0,
        access_token: 'tok-r1-refreshed',
        expires_time: now + 7200_000,
        un: 'stu_r1',
      })) as typeof fetch,
      scoreFetcher: vi.fn(async () => {
        scoreCalls += 1;
        if (scoreCalls === 1) {
          // 模拟首次 score 请求期间并发写入了 step-02 草稿，并触发 code=2 续期
          const latest = state.ilabRuns.get(run.id)!;
          latest.stepDrafts = {
            ...(latest.stepDrafts as Record<string, unknown>),
            'step-02': { savedAt: now - 1000 },
          };
          return Response.json({ code: 2, msg: 'access_token超时' });
        }
        if (scoreCalls === 2) {
          return Response.json({ code: 8, msg: '非法实验开始时间' });
        }
        return Response.json({ code: 0 });
      }) as typeof fetch,
      reportFetcher: vi.fn(async () => Response.json({ code: 0 })) as typeof fetch,
    });

    expect(result.ok).toBe(true);
    expect(scoreCalls).toBe(3);
    const savedDrafts = state.ilabRuns.get(run.id)?.stepDrafts as Record<string, unknown>;
    expect(savedDrafts).toHaveProperty('step-01');
    expect(savedDrafts).toHaveProperty('step-02');
    expect((savedDrafts.courseState as Record<string, unknown>).tokenIssuedAtMs).toBeGreaterThanOrEqual(now - 5000);
  });
});
