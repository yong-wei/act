import { fileURLToPath } from 'node:url';
import { AuthTrack, ClassEnrollmentStatus, Prisma } from '@prisma/client';
import { createPrismaClient } from '../../src/lib/prisma-client';
import { freezeStudentClassWindowSnapshot } from '../../src/lib/class-enrollment-window';
import {
  buildLoginName,
  getDefaultInternalSchoolConfig,
  hasMutualPrefixConflict,
  isValidLoginNameForPrefix,
  isValidMemberId,
  isValidSchoolPrefix,
} from '../../src/lib/school-identity';

export type BackfillMode = 'dry-run' | 'apply' | 'verify';

export interface BackfillInvariantReport {
  missingInternalSchoolCount: number;
  invalidSchoolPrefixCount: number;
  mutualPrefixConflictCount: number;
  duplicateLoginNameCount: number;
  loginNameLegacyIdentifierCollisionCount: number;
  invalidLoginNameFormatCount: number;
  duplicateEmployeeNumberCount: number;
  unloginableLocalUserCount: number;
  missingActiveWindowCount: number;
  multipleActiveWindowsCount: number;
  archivedClassActiveWindowCount: number;
  windowJoinedBeforeClassCount: number;
  archivedWindowAfterArchivedAtCount: number;
  snapshotWindowBoundsMismatchCount: number;
  windowEvidenceBoundaryDriftCount: number;
  orphanActiveWindowCount: number;
  closedWindowMissingSnapshotCount: number;
  classesWithoutSchoolCount: number;
  ilabLinkMismatchCount: number;
  unverifiedIlabClaimedNameCount: number;
}

export interface BackfillPlanSummary {
  createInternalSchool: boolean;
  updateUsersCount: number;
  blankEmployeeNumbersCleaned: number;
  updateClassesCount: number;
  createActiveWindowsCount: number;
  createArchivedClassWindowsCount: number;
  createHistoricalWindowsCount: number;
  repairedActiveWindowJoinedAtCount: number;
  repairedClosedWindowBoundsCount: number;
  repairedIncompleteSnapshotsCount: number;
  createIlabLinksCount: number;
  cleanedUnverifiedIlabClaimedNamesCount: number;
  malformedLegacyIds: Array<{ userId: string; rawId: string; legacyLoginPreserved: boolean }>;
  loginNameCollisions: Array<{ userId: string; candidateLoginName: string; reason?: string }>;
  duplicateEmployeeNumbers: Array<{ schoolId: string; employeeNumber: string; userIds: string[] }>;
  unloginableUsers: Array<{ userId: string; reason: string }>;
  missingArchivedAtClasses: Array<{ classId: string; reason: string }>;
  overlappingHistoricalSkipped: number;
  overlappingHistoricalDetails: Array<{ userId: string; classId: string; reason: string }>;
}

export interface BackfillResult {
  status: 'ok' | 'violation';
  mode: BackfillMode;
  summary: BackfillPlanSummary;
  invariants: BackfillInvariantReport;
}

export class BackfillInvariantError extends Error {
  constructor(
    public readonly code: string,
    public readonly report?: BackfillInvariantReport,
    public readonly summary?: BackfillPlanSummary,
  ) {
    super(report ? `${code}:${JSON.stringify(report)}` : code);
    this.name = 'BackfillInvariantError';
  }
}

export function parseBackfillArgs(argv: readonly string[]): BackfillMode {
  for (const arg of argv) {
    if (arg === '--mode=apply' || arg === '--apply') return 'apply';
    if (arg === '--mode=verify' || arg === '--verify') return 'verify';
    if (arg === '--mode=dry-run' || arg === '--dry-run') return 'dry-run';
    if (arg.startsWith('--mode=')) {
      throw new BackfillInvariantError(`unsupported-mode:${arg}`);
    }
  }
  return 'dry-run';
}

function parseIlabSessionState(raw: string | null): {
  school: string | null;
  explicitDisplayName: string | null;
  explicitNameVerified: boolean;
  studentNumber: string | null;
} {
  if (!raw) {
    return {
      school: null,
      explicitDisplayName: null,
      explicitNameVerified: false,
      studentNumber: null,
    };
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const pick = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
    // P0-3：绝不把缺乏来源标记的历史 session_state.displayName 提升为可信姓名；
    // 仅接受显式带有 explicitNameVerified === true 与 explicitDisplayName 的上游声明。
    const explicitDisplayName = parsed.explicitNameVerified === true
      ? pick(parsed.explicitDisplayName)
      : null;
    return {
      school: pick(parsed.school),
      explicitDisplayName,
      explicitNameVerified: Boolean(explicitDisplayName),
      studentNumber: pick(parsed.studentNumber),
    };
  } catch {
    return {
      school: null,
      explicitDisplayName: null,
      explicitNameVerified: false,
      studentNumber: null,
    };
  }
}

function splitProviderAccountId(providerAccountId: string): { appId: string; ilabUsername: string } {
  const sep = providerAccountId.indexOf(':');
  if (sep <= 0) {
    return { appId: 'ilab-x', ilabUsername: providerAccountId };
  }
  return {
    appId: providerAccountId.slice(0, sep),
    ilabUsername: providerAccountId.slice(sep + 1),
  };
}

function maxDate(...dates: Array<Date | null | undefined>): Date {
  const valid = dates.filter((item): item is Date => item instanceof Date && !Number.isNaN(item.getTime()));
  if (valid.length === 0) return new Date();
  return new Date(Math.max(...valid.map((item) => item.getTime())));
}

function isIncompletePlaceholderSnapshot(snapshot: {
  evidenceSummary: unknown;
  dimensionScores: unknown;
  studentSnapshotMeta?: unknown;
} | null | undefined): boolean {
  if (!snapshot) return true;
  const ev = snapshot.evidenceSummary && typeof snapshot.evidenceSummary === 'object' && !Array.isArray(snapshot.evidenceSummary)
    ? (snapshot.evidenceSummary as Record<string, unknown>)
    : null;
  const dim = snapshot.dimensionScores && typeof snapshot.dimensionScores === 'object' && !Array.isArray(snapshot.dimensionScores)
    ? (snapshot.dimensionScores as Record<string, unknown>)
    : null;
  const meta = snapshot.studentSnapshotMeta && typeof snapshot.studentSnapshotMeta === 'object' && !Array.isArray(snapshot.studentSnapshotMeta)
    ? (snapshot.studentSnapshotMeta as Record<string, unknown>)
    : null;
  if (!ev || typeof ev.factCount !== 'number') return true;
  if (!dim || !('dimensionCoverage' in dim)) return true;
  // v2 快照确保历史回填不含实时 StudentProfile 成绩或窗外可变学习路径/报告进度
  if (!meta || typeof meta.snapshotSchemaVersion !== 'number' || meta.snapshotSchemaVersion < 2) {
    return true;
  }
  return false;
}

function isEligibleLegacyLocalLoginUser(user: {
  isActive?: boolean | null;
  passwordHash?: string | null;
  accountSource?: string | null;
}): boolean {
  return user.isActive !== false && Boolean(user.passwordHash) && user.accountSource !== 'ILAB';
}

async function loadTrustedClassEvidenceByPair(
  tx: Prisma.TransactionClient,
): Promise<Map<string, { studentUserId: string; classId: string; minStart: Date; maxEnd: Date }>> {
  const [studentStates, classReports] = await Promise.all([
    tx.studentState.findMany({
      where: {
        session: { classId: { not: null } },
      },
      select: {
        userId: true,
        submittedAt: true,
        session: {
          select: {
            classId: true,
            startTime: true,
            endTime: true,
          },
        },
      },
    }),
    tx.virtualSimulationReport.findMany({
      where: { classId: { not: null } },
      select: {
        userId: true,
        classId: true,
        createdAt: true,
      },
    }),
  ]);

  const evidenceByPair = new Map<string, { studentUserId: string; classId: string; minStart: Date; maxEnd: Date }>();
  const mergeEvidence = (studentUserId: string, classId: string, minStart: Date, maxEnd: Date) => {
    const key = `${classId}:${studentUserId}`;
    const prev = evidenceByPair.get(key);
    if (!prev) {
      evidenceByPair.set(key, { studentUserId, classId, minStart, maxEnd });
    } else {
      evidenceByPair.set(key, {
        studentUserId,
        classId,
        minStart: minStart < prev.minStart ? minStart : prev.minStart,
        maxEnd: maxEnd > prev.maxEnd ? maxEnd : prev.maxEnd,
      });
    }
  };
  for (const st of studentStates) {
    const cid = st.session?.classId;
    if (!cid) continue;
    const start = st.session.startTime;
    const end = st.session.endTime ?? st.submittedAt ?? st.session.startTime;
    mergeEvidence(st.userId, cid, start, end >= start ? end : start);
  }
  for (const rep of classReports) {
    if (!rep.classId) continue;
    mergeEvidence(rep.userId, rep.classId, rep.createdAt, rep.createdAt);
  }
  return evidenceByPair;
}

async function computeInvariants(tx: Prisma.TransactionClient): Promise<BackfillInvariantReport> {
  // 全量使用 Prisma ORM 查询以确保在任何 PostgreSQL schema（含 ?schema= 临时集成测试 schema）中严格隔离
  const schools = await tx.school.findMany({
    select: { id: true, prefix: true, isInternal: true, isActive: true },
  });
  const missingInternalSchoolCount = schools.some((s) => s.isInternal && s.isActive) ? 0 : 1;
  const invalidSchoolPrefixCount = schools.filter((s) => !isValidSchoolPrefix(s.prefix)).length;

  let mutualPrefixConflictCount = 0;
  for (let i = 0; i < schools.length; i += 1) {
    const otherPrefixes = schools.filter((_, idx) => idx !== i).map((s) => s.prefix);
    if (hasMutualPrefixConflict(schools[i].prefix, otherPrefixes)) {
      mutualPrefixConflictCount += 1;
    }
  }

  const allUsers = await tx.user.findMany({
    select: {
      id: true,
      loginName: true,
      employeeNumber: true,
      passwordHash: true,
      accountSource: true,
      authTrack: true,
      isActive: true,
      schoolId: true,
      school: { select: { prefix: true, isInternal: true } },
      profile: { select: { studentNumber: true, classId: true } },
      accounts: {
        select: { provider: true, providerAccountId: true, session_state: true },
      },
    },
  });

  const seenLogin = new Map<string, number>();
  const seenSchoolEmp = new Map<string, number>();
  const internalLegacyIdCounts = new Map<string, number>();
  const internalLegacyOwnersByToken = new Map<string, Set<string>>();
  const profileClassByUserId = new Map<string, string | null>();
  const ilabAccountByProviderId = new Map<string, { userId: string; sessionState: string | null }>();
  let invalidLoginNameFormatCount = 0;

  const recordInternalLegacyOwner = (token: string, userId: string) => {
    if (!token) return;
    let set = internalLegacyOwnersByToken.get(token);
    if (!set) {
      set = new Set<string>();
      internalLegacyOwnersByToken.set(token, set);
    }
    set.add(userId);
  };

  for (const user of allUsers) {
    profileClassByUserId.set(user.id, user.profile?.classId ?? null);
    for (const acc of user.accounts) {
      if (acc.provider === 'ilab-x') {
        ilabAccountByProviderId.set(acc.providerAccountId, {
          userId: user.id,
          sessionState: acc.session_state ?? null,
        });
      }
    }
    if (user.loginName !== null) {
      const login = user.loginName;
      const lower = login.toLowerCase();
      seenLogin.set(lower, (seenLogin.get(lower) ?? 0) + 1);
      if (login.includes('_') || login !== lower) {
        invalidLoginNameFormatCount += 1;
      } else if (user.school && !isValidLoginNameForPrefix(login, user.school.prefix)) {
        invalidLoginNameFormatCount += 1;
      }
    }
    const trimmedEmp = user.employeeNumber?.trim() ?? '';
    if (user.schoolId && trimmedEmp) {
      const empKey = `${user.schoolId}:${trimmedEmp}`;
      seenSchoolEmp.set(empKey, (seenSchoolEmp.get(empKey) ?? 0) + 1);
    }
    if (user.school?.isInternal || user.schoolId === null) {
      const legacyEmp = trimmedEmp.toLowerCase();
      const legacyStu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
      const eligibleLegacy = isEligibleLegacyLocalLoginUser(user);
      if (legacyEmp) {
        if (eligibleLegacy) {
          internalLegacyIdCounts.set(legacyEmp, (internalLegacyIdCounts.get(legacyEmp) ?? 0) + 1);
          recordInternalLegacyOwner(legacyEmp, user.id);
        }
      }
      if (legacyStu && legacyStu !== legacyEmp) {
        if (eligibleLegacy) {
          internalLegacyIdCounts.set(legacyStu, (internalLegacyIdCounts.get(legacyStu) ?? 0) + 1);
          recordInternalLegacyOwner(legacyStu, user.id);
        }
      }
    }
  }

  let loginNameLegacyIdentifierCollisionCount = 0;
  for (const user of allUsers) {
    if (!user.loginName) continue;
    const owners = internalLegacyOwnersByToken.get(user.loginName.toLowerCase());
    if (owners && [...owners].some((ownerId) => ownerId !== user.id)) {
      loginNameLegacyIdentifierCollisionCount += 1;
    }
  }

  const duplicateLoginNameCount = [...seenLogin.values()].filter((count) => count > 1).length;
  const duplicateEmployeeNumberCount = [...seenSchoolEmp.values()].filter((count) => count > 1).length;

  let unloginableLocalUserCount = 0;
  for (const user of allUsers) {
    if (user.isActive === false) continue;
    if (!user.passwordHash) continue;
    if (user.accounts.some((a) => a.provider === 'platform')) continue;
    if (user.loginName) continue;
    const legacyEmp = user.employeeNumber?.trim().toLowerCase() ?? '';
    const legacyStu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
    // 历史上本身无任何学号/工号的孤立记录在升级前即不可本地登录；此处校验凡有学号/工号的可登录账号均保留唯一登录路径
    if (!legacyEmp && !legacyStu) continue;
    const isInternalScope = user.school?.isInternal || user.schoolId === null;
    const hasUniqueInternalLegacy = isInternalScope && (
      (Boolean(legacyEmp) && internalLegacyIdCounts.get(legacyEmp) === 1)
      || (Boolean(legacyStu) && internalLegacyIdCounts.get(legacyStu) === 1)
    );
    if (!hasUniqueInternalLegacy) {
      unloginableLocalUserCount += 1;
    }
  }

  const allClasses = await tx.class.findMany({
    select: { id: true, schoolId: true, isActive: true, createdAt: true, archivedAt: true },
  });
  const classInfoById = new Map(allClasses.map((c) => [c.id, c]));
  const classesWithoutSchoolCount = allClasses.filter((c) => c.schoolId === null).length;

  const allWindows = await tx.classEnrollmentWindow.findMany({
    select: {
      id: true,
      classId: true,
      studentUserId: true,
      status: true,
      joinedAt: true,
      leftAt: true,
      snapshot: {
        select: {
          id: true,
          windowStart: true,
          windowEnd: true,
          evidenceSummary: true,
          dimensionScores: true,
          studentSnapshotMeta: true,
        },
      },
    },
  });

  const evidenceByPair = await loadTrustedClassEvidenceByPair(tx);
  const evidenceByStudent = new Map<string, Array<{ classId: string; minStart: Date; maxEnd: Date }>>();
  for (const ev of evidenceByPair.values()) {
    const list = evidenceByStudent.get(ev.studentUserId) ?? [];
    list.push({ classId: ev.classId, minStart: ev.minStart, maxEnd: ev.maxEnd });
    evidenceByStudent.set(ev.studentUserId, list);
  }

  const activeWindowCountByStudent = new Map<string, number>();
  const activeClassSetByStudent = new Set<string>();
  let archivedClassActiveWindowCount = 0;
  let windowJoinedBeforeClassCount = 0;
  let archivedWindowAfterArchivedAtCount = 0;
  let snapshotWindowBoundsMismatchCount = 0;
  let windowEvidenceBoundaryDriftCount = 0;
  let orphanActiveWindowCount = 0;
  let closedWindowMissingSnapshotCount = 0;

  for (const w of allWindows) {
    const cls = classInfoById.get(w.classId);
    if (cls && w.joinedAt.getTime() < cls.createdAt.getTime()) {
      windowJoinedBeforeClassCount += 1;
    }
    const isActiveWindow = w.status === ClassEnrollmentStatus.ACTIVE && w.leftAt === null;
    if (isActiveWindow) {
      activeWindowCountByStudent.set(w.studentUserId, (activeWindowCountByStudent.get(w.studentUserId) ?? 0) + 1);
      activeClassSetByStudent.add(`${w.studentUserId}:${w.classId}`);
      if (cls && cls.isActive === false) {
        archivedClassActiveWindowCount += 1;
      }
      const ownEv = evidenceByPair.get(`${w.classId}:${w.studentUserId}`);
      if (ownEv && cls) {
        const expectedEarliest = maxDate(cls.createdAt, ownEv.minStart);
        if (w.joinedAt.getTime() > expectedEarliest.getTime()) {
          windowEvidenceBoundaryDriftCount += 1;
        }
      }
      const profileClassId = profileClassByUserId.get(w.studentUserId) ?? null;
      if (profileClassId === null || profileClassId !== w.classId) {
        orphanActiveWindowCount += 1;
      }
    } else {
      if (cls && cls.isActive === false) {
        if (!cls.archivedAt || !w.leftAt || w.leftAt.getTime() > cls.archivedAt.getTime()) {
          archivedWindowAfterArchivedAtCount += 1;
        }
      }
      if (w.leftAt) {
        const studentEvs = evidenceByStudent.get(w.studentUserId) ?? [];
        const overlapsLaterClassEvidence = studentEvs.some((otherEv) => {
          if (otherEv.classId === w.classId) return false;
          const otherCls = classInfoById.get(otherEv.classId);
          if (!otherCls) return false;
          const otherStart = maxDate(otherCls.createdAt, otherEv.minStart);
          return otherStart.getTime() > w.joinedAt.getTime() && w.leftAt!.getTime() >= otherStart.getTime();
        });
        if (overlapsLaterClassEvidence) {
          windowEvidenceBoundaryDriftCount += 1;
        }
      }
      if (isIncompletePlaceholderSnapshot(w.snapshot)) {
        closedWindowMissingSnapshotCount += 1;
      } else if (w.snapshot && w.leftAt) {
        if (
          w.snapshot.windowStart.getTime() !== w.joinedAt.getTime()
          || w.snapshot.windowEnd.getTime() !== w.leftAt.getTime()
        ) {
          snapshotWindowBoundsMismatchCount += 1;
        }
      }
    }
  }

  let missingActiveWindowCount = 0;
  for (const [userId, classId] of profileClassByUserId.entries()) {
    if (!classId) continue;
    const cls = classInfoById.get(classId);
    if (cls && cls.isActive === true && !activeClassSetByStudent.has(`${userId}:${classId}`)) {
      missingActiveWindowCount += 1;
    }
  }
  const multipleActiveWindowsCount = [...activeWindowCountByStudent.values()].filter((c) => c > 1).length;

  const allIlabLinks = await tx.ilabIdentityLink.findMany({
    select: { userId: true, providerAccountId: true, pairingMethod: true, claimedName: true },
  });
  let ilabLinkMismatchCount = 0;
  let unverifiedIlabClaimedNameCount = 0;
  for (const link of allIlabLinks) {
    const accountEntry = ilabAccountByProviderId.get(link.providerAccountId);
    if (!accountEntry || accountEntry.userId !== link.userId) {
      ilabLinkMismatchCount += 1;
    } else if (link.pairingMethod === 'backfill' && link.claimedName?.trim()) {
      const parsed = parseIlabSessionState(accountEntry.sessionState);
      if (!parsed.explicitNameVerified || parsed.explicitDisplayName !== link.claimedName.trim()) {
        unverifiedIlabClaimedNameCount += 1;
      }
    }
  }

  return {
    missingInternalSchoolCount,
    invalidSchoolPrefixCount,
    mutualPrefixConflictCount,
    duplicateLoginNameCount,
    loginNameLegacyIdentifierCollisionCount,
    invalidLoginNameFormatCount,
    duplicateEmployeeNumberCount,
    unloginableLocalUserCount,
    missingActiveWindowCount,
    multipleActiveWindowsCount,
    archivedClassActiveWindowCount,
    windowJoinedBeforeClassCount,
    archivedWindowAfterArchivedAtCount,
    snapshotWindowBoundsMismatchCount,
    windowEvidenceBoundaryDriftCount,
    orphanActiveWindowCount,
    closedWindowMissingSnapshotCount,
    classesWithoutSchoolCount,
    ilabLinkMismatchCount,
    unverifiedIlabClaimedNameCount,
  };
}

function hasInvariantViolations(report: BackfillInvariantReport): boolean {
  return Object.values(report).some((count) => count > 0);
}

function hasBlockingPlanConflicts(summary: BackfillPlanSummary): boolean {
  return (
    summary.duplicateEmployeeNumbers.length > 0
    || summary.loginNameCollisions.length > 0
    || summary.unloginableUsers.length > 0
    || summary.missingArchivedAtClasses.length > 0
    || summary.overlappingHistoricalSkipped > 0
  );
}

export async function runSchoolIsolationAndSnapshotBackfill(
  db: ReturnType<typeof createPrismaClient>,
  mode: BackfillMode,
): Promise<BackfillResult> {
  const attempts = 3;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('act:backfill-school-isolation-and-snapshots'))`;

        if (mode === 'verify') {
          const invariants = await computeInvariants(tx);
          return {
            status: hasInvariantViolations(invariants) ? 'violation' : 'ok',
            mode,
            summary: {
              createInternalSchool: false,
              updateUsersCount: 0,
              blankEmployeeNumbersCleaned: 0,
              updateClassesCount: 0,
              createActiveWindowsCount: 0,
              createArchivedClassWindowsCount: 0,
              createHistoricalWindowsCount: 0,
              repairedActiveWindowJoinedAtCount: 0,
              repairedClosedWindowBoundsCount: 0,
              repairedIncompleteSnapshotsCount: 0,
              createIlabLinksCount: 0,
              cleanedUnverifiedIlabClaimedNamesCount: 0,
              malformedLegacyIds: [],
              loginNameCollisions: [],
              duplicateEmployeeNumbers: [],
              unloginableUsers: [],
              missingArchivedAtClasses: [],
              overlappingHistoricalSkipped: 0,
              overlappingHistoricalDetails: [],
            },
            invariants,
          };
        }

        const defaults = getDefaultInternalSchoolConfig();
        let internalSchool = await tx.school.findFirst({
          where: { isInternal: true },
        });
        if (!internalSchool) {
          internalSchool = await tx.school.findFirst({
            where: {
              OR: [
                { code: defaults.code },
                { prefix: defaults.prefix },
                { name: defaults.name },
              ],
            },
          });
        }

        const createInternalSchool = !internalSchool;
        if (createInternalSchool && mode === 'apply') {
          internalSchool = await tx.school.create({
            data: {
              code: defaults.code,
              name: defaults.name,
              prefix: defaults.prefix,
              authTrack: AuthTrack.CENTRAL_OIDC,
              isInternal: true,
              isActive: true,
            },
          });
        }

        const effectiveInternalId = internalSchool?.id ?? '__planned_internal_school__';
        const effectiveInternalPrefix = internalSchool?.prefix ?? defaults.prefix;

        const schools = await tx.school.findMany({
          select: { id: true, code: true, name: true, prefix: true, authTrack: true, isInternal: true },
        });
        const schoolById = new Map(schools.map((s) => [s.id, s]));
        if (internalSchool) {
          schoolById.set(internalSchool.id, internalSchool);
        } else {
          schoolById.set(effectiveInternalId, {
            id: effectiveInternalId,
            code: defaults.code,
            name: defaults.name,
            prefix: defaults.prefix,
            authTrack: AuthTrack.CENTRAL_OIDC,
            isInternal: true,
          });
        }

        const schoolByNameLower = new Map(schools.map((s) => [s.name.trim().toLowerCase(), s]));

        const users = await tx.user.findMany({
          select: {
            id: true,
            name: true,
            role: true,
            accountSource: true,
            employeeNumber: true,
            passwordHash: true,
            isActive: true,
            schoolId: true,
            loginName: true,
            authTrack: true,
            profile: {
              select: {
                studentNumber: true,
                classId: true,
                createdAt: true,
                updatedAt: true,
              },
            },
            accounts: {
              select: {
                provider: true,
                providerAccountId: true,
                session_state: true,
              },
            },
          },
          orderBy: { id: 'asc' },
        });

        const usedLoginNames = new Set(
          users
            .map((user) => user.loginName?.trim().toLowerCase())
            .filter((item): item is string => Boolean(item)),
        );

        const rawMalformedLegacyIds: Array<{ userId: string; rawId: string }> = [];
        const loginNameCollisions: Array<{ userId: string; candidateLoginName: string; reason?: string }> = [];
        const empGroupBySchool = new Map<string, { schoolId: string; employeeNumber: string; userIds: string[] }>();
        const plannedUserUpdates: Array<{
          userId: string;
          schoolId?: string;
          authTrack?: AuthTrack;
          loginName?: string;
          clearBlankEmployeeNumber?: boolean;
        }> = [];
        const userSchoolMap = new Map<string, string | null>();
        const finalLoginNameByUser = new Map<string, string | null>();
        let blankEmployeeNumbersCleaned = 0;

        // 先计算每个用户的目标学校及全部活跃校内历史登录标识集合，用于交叉遮蔽预检（P0-1）
        const internalLegacyOwnersPlan = new Map<string, Set<string>>();
        const recordPlannedInternalLegacy = (token: string, userId: string) => {
          if (!token) return;
          let set = internalLegacyOwnersPlan.get(token);
          if (!set) {
            set = new Set<string>();
            internalLegacyOwnersPlan.set(token, set);
          }
          set.add(userId);
        };
        for (const user of users) {
          const ilabAccount = user.accounts.find((a) => a.provider === 'ilab-x');
          const ilabClaims = ilabAccount ? parseIlabSessionState(ilabAccount.session_state) : null;
          let desiredSchoolId = user.schoolId;
          if (!desiredSchoolId) {
            if (user.accountSource === 'ILAB') {
              const matchedSchool = ilabClaims?.school
                ? schoolByNameLower.get(ilabClaims.school.toLowerCase())
                : undefined;
              desiredSchoolId = matchedSchool?.id ?? null;
            } else {
              desiredSchoolId = effectiveInternalId;
            }
          }
          userSchoolMap.set(user.id, desiredSchoolId);
          const isInternalScope = desiredSchoolId === effectiveInternalId
            || desiredSchoolId === null
            || schoolById.get(desiredSchoolId)?.isInternal;
          if (isInternalScope && isEligibleLegacyLocalLoginUser(user)) {
            const emp = user.employeeNumber?.trim().toLowerCase() ?? '';
            const stu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
            if (emp) recordPlannedInternalLegacy(emp, user.id);
            if (stu) recordPlannedInternalLegacy(stu, user.id);
          }
        }

        for (const user of users) {
          const hasPlatformAccount = user.accounts.some((a) => a.provider === 'platform');
          const desiredSchoolId = userSchoolMap.get(user.id) ?? null;

          const rawEmployeeNumber = user.employeeNumber;
          const trimmedEmployeeNumber = rawEmployeeNumber?.trim() ?? '';
          const clearBlankEmployeeNumber = rawEmployeeNumber !== null && trimmedEmployeeNumber === '';
          if (clearBlankEmployeeNumber) {
            blankEmployeeNumbersCleaned += 1;
          }
          if (desiredSchoolId && trimmedEmployeeNumber) {
            const empKey = `${desiredSchoolId}:${trimmedEmployeeNumber}`;
            const group = empGroupBySchool.get(empKey) ?? {
              schoolId: desiredSchoolId,
              employeeNumber: trimmedEmployeeNumber,
              userIds: [],
            };
            group.userIds.push(user.id);
            empGroupBySchool.set(empKey, group);
          }

          // P0-1: 只有已建立可信中央映射（provider='platform'）的存量账号才迁为 CENTRAL_OIDC；
          // 尚未绑定中央身份的存量本地密码账号保留 LOCAL_CREDENTIALS，确保升级与收紧模式下不断登。
          let desiredAuthTrack = user.authTrack;
          if (hasPlatformAccount) {
            desiredAuthTrack = AuthTrack.CENTRAL_OIDC;
          } else if (user.accountSource === 'PLATFORM' && user.passwordHash) {
            desiredAuthTrack = AuthTrack.LOCAL_CREDENTIALS;
          }

          let desiredLoginName = user.loginName;
          if (desiredLoginName) {
            const conflictingLegacyOwners = internalLegacyOwnersPlan.get(desiredLoginName.toLowerCase());
            if (conflictingLegacyOwners && [...conflictingLegacyOwners].some((ownerId) => ownerId !== user.id)) {
              loginNameCollisions.push({
                userId: user.id,
                candidateLoginName: desiredLoginName,
                reason: 'collides-with-other-user-legacy-identifier',
              });
            }
          } else if (desiredSchoolId) {
            const school = schoolById.get(desiredSchoolId);
            const prefix = school?.prefix ?? (desiredSchoolId === effectiveInternalId ? effectiveInternalPrefix : null);
            const rawId = trimmedEmployeeNumber || user.profile?.studentNumber?.trim() || '';
            if (prefix && rawId) {
              if (!isValidMemberId(rawId)) {
                rawMalformedLegacyIds.push({ userId: user.id, rawId });
              } else {
                const candidate = buildLoginName(prefix, rawId);
                const conflictingLegacyOwners = internalLegacyOwnersPlan.get(candidate.toLowerCase());
                if (usedLoginNames.has(candidate)) {
                  loginNameCollisions.push({
                    userId: user.id,
                    candidateLoginName: candidate,
                    reason: 'duplicate-login-name',
                  });
                } else if (conflictingLegacyOwners && [...conflictingLegacyOwners].some((ownerId) => ownerId !== user.id)) {
                  loginNameCollisions.push({
                    userId: user.id,
                    candidateLoginName: candidate,
                    reason: 'collides-with-other-user-legacy-identifier',
                  });
                } else {
                  usedLoginNames.add(candidate);
                  desiredLoginName = candidate;
                }
              }
            }
          }
          finalLoginNameByUser.set(user.id, desiredLoginName ?? null);

          if (
            desiredSchoolId !== user.schoolId
            || desiredAuthTrack !== user.authTrack
            || desiredLoginName !== user.loginName
            || clearBlankEmployeeNumber
          ) {
            plannedUserUpdates.push({
              userId: user.id,
              ...(desiredSchoolId && desiredSchoolId !== user.schoolId ? { schoolId: desiredSchoolId } : {}),
              ...(desiredAuthTrack !== user.authTrack ? { authTrack: desiredAuthTrack } : {}),
              ...(desiredLoginName && desiredLoginName !== user.loginName ? { loginName: desiredLoginName } : {}),
              ...(clearBlankEmployeeNumber ? { clearBlankEmployeeNumber: true } : {}),
            });
          }
        }

        const duplicateEmployeeNumbers = [...empGroupBySchool.values()].filter(
          (group) => group.userIds.length > 1,
        );

        const internalLegacyCounts = new Map<string, number>();
        for (const user of users) {
          const sid = userSchoolMap.get(user.id);
          const isInternalScope = sid === effectiveInternalId || sid === null || schoolById.get(sid ?? '')?.isInternal;
          if (!isInternalScope) continue;
          const emp = user.employeeNumber?.trim().toLowerCase() ?? '';
          const stu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
          if (emp) internalLegacyCounts.set(emp, (internalLegacyCounts.get(emp) ?? 0) + 1);
          if (stu && stu !== emp) internalLegacyCounts.set(stu, (internalLegacyCounts.get(stu) ?? 0) + 1);
        }

        const usersById = new Map(users.map((u) => [u.id, u]));
        const hasUniqueLegacyLogin = (userId: string): boolean => {
          const user = usersById.get(userId);
          if (!user) return false;
          const sid = userSchoolMap.get(user.id);
          const isInternalScope = sid === effectiveInternalId || sid === null || schoolById.get(sid ?? '')?.isInternal;
          const emp = user.employeeNumber?.trim().toLowerCase() ?? '';
          const stu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
          return Boolean(isInternalScope && (
            (Boolean(emp) && internalLegacyCounts.get(emp) === 1)
            || (Boolean(stu) && internalLegacyCounts.get(stu) === 1)
          ));
        };

        const malformedLegacyIds = rawMalformedLegacyIds.map((item) => ({
          ...item,
          legacyLoginPreserved: hasUniqueLegacyLogin(item.userId),
        }));

        const unloginableUsers: Array<{ userId: string; reason: string }> = [];
        for (const user of users) {
          if (user.isActive === false || !user.passwordHash) continue;
          if (user.accounts.some((a) => a.provider === 'platform')) continue;
          if (finalLoginNameByUser.get(user.id)) continue;
          const emp = user.employeeNumber?.trim().toLowerCase() ?? '';
          const stu = user.profile?.studentNumber?.trim().toLowerCase() ?? '';
          if (!emp && !stu) continue;
          if (!hasUniqueLegacyLogin(user.id)) {
            unloginableUsers.push({
              userId: user.id,
              reason: 'ambiguous-or-non-internal-malformed-legacy-identifier',
            });
          }
        }

        const classes = await tx.class.findMany({
          select: {
            id: true,
            teacherId: true,
            schoolId: true,
            isActive: true,
            archivedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        });
        const classById = new Map(classes.map((c) => [c.id, c]));

        const plannedClassUpdates: Array<{ classId: string; schoolId: string }> = [];
        for (const cls of classes) {
          if (!cls.schoolId) {
            const desiredSchoolId = userSchoolMap.get(cls.teacherId) ?? effectiveInternalId;
            plannedClassUpdates.push({ classId: cls.id, schoolId: desiredSchoolId });
          }
        }

        const existingWindows = await tx.classEnrollmentWindow.findMany({
          include: {
            snapshot: {
              select: {
                id: true,
                windowStart: true,
                windowEnd: true,
                evidenceSummary: true,
                dimensionScores: true,
                studentSnapshotMeta: true,
              },
            },
          },
        });

        // 预先加载纯可信班级归属证据（StudentState + VirtualSimulationReport.createdAt，不含 updatedAt），
        // 用于同时纠偏既有错误回填窗口与规划新建历史窗口。
        const evidenceByPair = await loadTrustedClassEvidenceByPair(tx);
        const evidenceByStudent = new Map<string, Array<{ classId: string; minStart: Date; maxEnd: Date }>>();
        for (const ev of evidenceByPair.values()) {
          const list = evidenceByStudent.get(ev.studentUserId) ?? [];
          list.push({ classId: ev.classId, minStart: ev.minStart, maxEnd: ev.maxEnd });
          evidenceByStudent.set(ev.studentUserId, list);
        }

        const existingWindowKeys = new Set(existingWindows.map((w) => `${w.classId}:${w.studentUserId}`));
        const existingClosedEndByStudent = new Map<string, Date>();
        const activeWindowByStudent = new Map<string, { id: string; classId: string; joinedAt: Date }>();
        const missingArchivedAtClassesMap = new Map<string, string>();
        const incompleteSnapshotWindows: Array<{
          id: string;
          classId: string;
          teacherId: string;
          studentUserId: string;
          joinedAt: Date;
          leftAt: Date;
        }> = [];
        const repairedClosedWindowBounds: Array<{
          id: string;
          classId: string;
          teacherId: string;
          studentUserId: string;
          joinedAt: Date;
          leftAt: Date;
        }> = [];
        const archivedActiveWindowsToClose: Array<{
          id: string;
          classId: string;
          teacherId: string;
          studentUserId: string;
          joinedAt: Date;
          leftAt: Date;
        }> = [];
        const repairedActiveWindowJoinedAts: Array<{
          id: string;
          newJoinedAt: Date;
        }> = [];

        // 第一子遍：先检查并修复既有已关闭窗口及已归档班旧 ACTIVE 窗口（含旧回填跨班证据越界纠偏与快照时间同步）
        const activeExistingWindows: typeof existingWindows = [];
        for (const w of existingWindows) {
          const cls = classById.get(w.classId);
          if (w.status === ClassEnrollmentStatus.ACTIVE && w.leftAt === null) {
            if (cls && cls.isActive === false) {
              if (!cls.archivedAt) {
                missingArchivedAtClassesMap.set(cls.id, 'archived-class-missing-archivedAt');
                continue;
              }
              const clampedJoinedAt = maxDate(w.joinedAt, cls.createdAt);
              const closeAt = cls.archivedAt;
              if (clampedJoinedAt.getTime() > closeAt.getTime()) {
                missingArchivedAtClassesMap.set(cls.id, 'archived-class-createdAt-after-archivedAt');
                continue;
              }
              archivedActiveWindowsToClose.push({
                id: w.id,
                classId: w.classId,
                teacherId: w.teacherId,
                studentUserId: w.studentUserId,
                joinedAt: clampedJoinedAt,
                leftAt: closeAt,
              });
              const prevEnd = existingClosedEndByStudent.get(w.studentUserId);
              if (!prevEnd || closeAt > prevEnd) {
                existingClosedEndByStudent.set(w.studentUserId, closeAt);
              }
            } else {
              activeExistingWindows.push(w);
            }
          } else {
            let effectiveJoinedAt = w.joinedAt;
            let effectiveLeftAt = w.leftAt ?? w.joinedAt;
            let boundsChanged = false;
            if (cls && effectiveJoinedAt.getTime() < cls.createdAt.getTime()) {
              effectiveJoinedAt = cls.createdAt;
              boundsChanged = true;
            }
            if (cls && cls.isActive === false) {
              if (!cls.archivedAt) {
                missingArchivedAtClassesMap.set(cls.id, 'archived-class-missing-archivedAt');
                continue;
              }
              if (effectiveLeftAt.getTime() > cls.archivedAt.getTime()) {
                effectiveLeftAt = cls.archivedAt;
                boundsChanged = true;
              }
            }
            // P1-1 自愈：若既有回填关闭窗口（endedReason 为 backfill*）越界覆盖了该生后续班级的真实最早证据，
            // 按纯可信证据（不含 Report.updatedAt）收窄其 leftAt 并同步重建 v2 快照。
            if (w.endedReason === 'backfill' || w.endedReason === 'backfill-archived-class') {
              const studentEvs = evidenceByStudent.get(w.studentUserId) ?? [];
              let earliestSubsequentStart: Date | null = null;
              for (const otherEv of studentEvs) {
                if (otherEv.classId === w.classId) continue;
                const otherCls = classById.get(otherEv.classId);
                if (!otherCls) continue;
                const otherStart = maxDate(otherCls.createdAt, otherEv.minStart);
                if (otherStart.getTime() > effectiveJoinedAt.getTime()) {
                  if (!earliestSubsequentStart || otherStart < earliestSubsequentStart) {
                    earliestSubsequentStart = otherStart;
                  }
                }
              }
              if (earliestSubsequentStart && effectiveLeftAt.getTime() >= earliestSubsequentStart.getTime()) {
                const ownEv = evidenceByPair.get(`${w.classId}:${w.studentUserId}`);
                const maxBeforeNext = new Date(earliestSubsequentStart.getTime() - 1000);
                const targetEnd = ownEv && ownEv.maxEnd.getTime() <= maxBeforeNext.getTime()
                  ? maxDate(effectiveJoinedAt, ownEv.maxEnd)
                  : maxBeforeNext;
                if (targetEnd.getTime() >= effectiveJoinedAt.getTime() && targetEnd.getTime() < effectiveLeftAt.getTime()) {
                  effectiveLeftAt = targetEnd;
                  boundsChanged = true;
                }
              }
            }
            if (effectiveLeftAt.getTime() < effectiveJoinedAt.getTime()) {
              effectiveLeftAt = effectiveJoinedAt;
              boundsChanged = true;
            }
            const prevEnd = existingClosedEndByStudent.get(w.studentUserId);
            if (!prevEnd || effectiveLeftAt > prevEnd) {
              existingClosedEndByStudent.set(w.studentUserId, effectiveLeftAt);
            }
            const snapshotBoundsDrifted = Boolean(
              w.snapshot
              && (
                w.snapshot.windowStart.getTime() !== effectiveJoinedAt.getTime()
                || w.snapshot.windowEnd.getTime() !== effectiveLeftAt.getTime()
              ),
            );
            if (boundsChanged) {
              repairedClosedWindowBounds.push({
                id: w.id,
                classId: w.classId,
                teacherId: w.teacherId,
                studentUserId: w.studentUserId,
                joinedAt: effectiveJoinedAt,
                leftAt: effectiveLeftAt,
              });
            } else if (isIncompletePlaceholderSnapshot(w.snapshot) || snapshotBoundsDrifted) {
              incompleteSnapshotWindows.push({
                id: w.id,
                classId: w.classId,
                teacherId: w.teacherId,
                studentUserId: w.studentUserId,
                joinedAt: effectiveJoinedAt,
                leftAt: effectiveLeftAt,
              });
            }
          }
        }

        // 第二子遍：校验并修复既有 ACTIVE 窗口起点（既不能早于建班时间，也不能因旧回填被错误推迟到本班首次课堂之后）
        for (const w of activeExistingWindows) {
          const cls = classById.get(w.classId);
          let effectiveJoinedAt = w.joinedAt;
          let joinedChanged = false;
          if (cls && effectiveJoinedAt.getTime() < cls.createdAt.getTime()) {
            effectiveJoinedAt = cls.createdAt;
            joinedChanged = true;
          }
          const ownEv = evidenceByPair.get(`${w.classId}:${w.studentUserId}`);
          if (cls && ownEv) {
            const earliestOwn = maxDate(cls.createdAt, ownEv.minStart);
            if (effectiveJoinedAt.getTime() > earliestOwn.getTime()) {
              const lastClosed = existingClosedEndByStudent.get(w.studentUserId) ?? null;
              const minAllowed = maxDate(
                cls.createdAt,
                lastClosed ? new Date(lastClosed.getTime() + 1000) : null,
              );
              if (minAllowed.getTime() <= earliestOwn.getTime()) {
                effectiveJoinedAt = earliestOwn;
                joinedChanged = true;
              }
            }
          }
          if (joinedChanged) {
            repairedActiveWindowJoinedAts.push({
              id: w.id,
              newJoinedAt: effectiveJoinedAt,
            });
          }
          activeWindowByStudent.set(w.studentUserId, {
            id: w.id,
            classId: w.classId,
            joinedAt: effectiveJoinedAt,
          });
        }

        const plannedHistoricalWindows: Array<{
          classId: string;
          studentUserId: string;
          teacherId: string;
          schoolId: string | null;
          status: ClassEnrollmentStatus;
          joinedAt: Date;
          leftAt: Date;
          endedReason: string;
          clearArchivedProfileClassId?: boolean;
        }> = [];
        const plannedActiveWindows: Array<{
          classId: string;
          studentUserId: string;
          teacherId: string;
          schoolId: string | null;
          joinedAt: Date;
        }> = [];
        let createArchivedClassWindowsCount = 0;
        let overlappingHistoricalSkipped = 0;
        const overlappingHistoricalDetails: Array<{ userId: string; classId: string; reason: string }> = [];

        // 第一步：先按学生重建所有历史关闭窗口（含已归档班级，按时间升序排列，绝不使用 Class.updatedAt 或 Report.updatedAt）
        const historicalByStudent = new Map<string, Array<{
          classId: string;
          minStart: Date;
          maxEnd: Date;
          fromArchivedProfile: boolean;
        }>>();

        for (const user of users) {
          const currentClassId = user.profile?.classId;
          if (!currentClassId) continue;
          const cls = classById.get(currentClassId);
          if (!cls) continue;
          if (cls.isActive === false && !existingWindowKeys.has(`${currentClassId}:${user.id}`)) {
            if (!cls.archivedAt) {
              missingArchivedAtClassesMap.set(cls.id, 'archived-class-missing-archivedAt');
              continue;
            }
            const ev = evidenceByPair.get(`${currentClassId}:${user.id}`);
            const rawStart = maxDate(cls.createdAt, ev?.minStart ?? user.profile?.createdAt ?? cls.createdAt);
            const start = rawStart > cls.archivedAt ? cls.createdAt : rawStart;
            if (start.getTime() > cls.archivedAt.getTime()) {
              missingArchivedAtClassesMap.set(cls.id, 'archived-class-createdAt-after-archivedAt');
              continue;
            }
            const end = cls.archivedAt;
            const list = historicalByStudent.get(user.id) ?? [];
            list.push({
              classId: currentClassId,
              minStart: start,
              maxEnd: end,
              fromArchivedProfile: true,
            });
            historicalByStudent.set(user.id, list);
          }
        }

        for (const ev of evidenceByPair.values()) {
          const pairKey = `${ev.classId}:${ev.studentUserId}`;
          if (existingWindowKeys.has(pairKey)) continue;
          const cls = classById.get(ev.classId);
          const student = usersById.get(ev.studentUserId);
          if (!cls || !student) continue;
          const isActiveCurrentClass = student.profile?.classId === ev.classId && cls.isActive === true;
          if (isActiveCurrentClass) continue;

          if (cls.isActive === false && !cls.archivedAt) {
            missingArchivedAtClassesMap.set(cls.id, 'archived-class-missing-archivedAt');
            continue;
          }

          const existingList = historicalByStudent.get(ev.studentUserId) ?? [];
          if (existingList.some((item) => item.classId === ev.classId)) continue;

          const clampedStart = maxDate(cls.createdAt, ev.minStart);
          let clampedEnd = maxDate(clampedStart, ev.maxEnd);
          if (cls.isActive === false && cls.archivedAt) {
            if (clampedStart.getTime() > cls.archivedAt.getTime()) {
              overlappingHistoricalSkipped += 1;
              overlappingHistoricalDetails.push({
                userId: ev.studentUserId,
                classId: ev.classId,
                reason: 'historical-evidence-after-class-archivedAt',
              });
              continue;
            }
            if (clampedEnd.getTime() > cls.archivedAt.getTime()) {
              clampedEnd = cls.archivedAt;
            }
          }
          existingList.push({
            classId: ev.classId,
            minStart: clampedStart,
            maxEnd: clampedEnd,
            fromArchivedProfile: false,
          });
          historicalByStudent.set(ev.studentUserId, existingList);
        }

        const latestHistoricalEndByStudent = new Map<string, Date>(existingClosedEndByStudent);
        for (const [studentUserId, entries] of historicalByStudent.entries()) {
          entries.sort((a, b) => a.minStart.getTime() - b.minStart.getTime());
          const existingActive = activeWindowByStudent.get(studentUserId);
          const student = usersById.get(studentUserId);
          const currentActiveClassId = student?.profile?.classId ?? null;
          const currentActiveClass = currentActiveClassId ? classById.get(currentActiveClassId) : undefined;
          const currentActiveEvidence = currentActiveClassId && currentActiveClass?.isActive
            ? evidenceByPair.get(`${currentActiveClassId}:${studentUserId}`)
            : undefined;
          // 已知后续在读班级的首次真实课堂证据也构成原班历史窗口的硬上界，防止旧班窗口把新班课堂吞进旧班
          const activeClassUpperBound = existingActive?.joinedAt
            ?? (currentActiveEvidence ? maxDate(currentActiveClass!.createdAt, currentActiveEvidence.minStart) : null);

          let cursorEnd = existingClosedEndByStudent.get(studentUserId) ?? null;

          for (const entry of entries) {
            const cls = classById.get(entry.classId);
            if (!cls) continue;
            let joinedAt = entry.minStart;
            if (cursorEnd && joinedAt.getTime() <= cursorEnd.getTime()) {
              joinedAt = new Date(cursorEnd.getTime() + 1000);
            }
            let leftAt = entry.maxEnd;
            if (activeClassUpperBound && leftAt.getTime() >= activeClassUpperBound.getTime()) {
              leftAt = new Date(activeClassUpperBound.getTime() - 1000);
            }
            if (cls.isActive === false && cls.archivedAt && leftAt.getTime() > cls.archivedAt.getTime()) {
              leftAt = cls.archivedAt;
            }
            if (leftAt.getTime() < joinedAt.getTime()) {
              overlappingHistoricalSkipped += 1;
              overlappingHistoricalDetails.push({
                userId: studentUserId,
                classId: entry.classId,
                reason: 'historical-evidence-overlaps-existing-or-active-window',
              });
              continue;
            }
            const resolvedSchoolId = cls.schoolId ?? userSchoolMap.get(cls.teacherId) ?? effectiveInternalId;
            plannedHistoricalWindows.push({
              classId: entry.classId,
              studentUserId,
              teacherId: cls.teacherId,
              schoolId: resolvedSchoolId === effectiveInternalId && !internalSchool ? null : resolvedSchoolId,
              status: cls.isActive ? ClassEnrollmentStatus.TRANSFERRED : ClassEnrollmentStatus.GRADUATED,
              joinedAt,
              leftAt,
              endedReason: entry.fromArchivedProfile ? 'backfill-archived-class' : 'backfill',
              clearArchivedProfileClassId: entry.fromArchivedProfile,
            });
            if (entry.fromArchivedProfile) {
              createArchivedClassWindowsCount += 1;
            }
            existingWindowKeys.add(`${entry.classId}:${studentUserId}`);
            cursorEnd = leftAt;
            const prevLatest = latestHistoricalEndByStudent.get(studentUserId);
            if (!prevLatest || leftAt > prevLatest) {
              latestHistoricalEndByStudent.set(studentUserId, leftAt);
            }
          }
        }

        // 第二步：仅对 isActive=true 的当前在读班级创建 ACTIVE 窗口，起点绝不早于班级创建或历史窗口结束
        for (const user of users) {
          const currentClassId = user.profile?.classId;
          if (!currentClassId) continue;
          const cls = classById.get(currentClassId);
          if (!cls || cls.isActive === false) continue;
          if (activeWindowByStudent.has(user.id)) continue;
          if (existingWindowKeys.has(`${currentClassId}:${user.id}`)) continue;

          const lastClosed = latestHistoricalEndByStudent.get(user.id) ?? null;
          const minAllowedStart = maxDate(
            cls.createdAt,
            lastClosed ? new Date(lastClosed.getTime() + 1000) : null,
          );
          const ev = evidenceByPair.get(`${currentClassId}:${user.id}`);
          const joinedAt = ev
            ? maxDate(minAllowedStart, ev.minStart)
            : maxDate(minAllowedStart, user.profile?.createdAt);

          const resolvedSchoolId = cls.schoolId ?? userSchoolMap.get(cls.teacherId) ?? effectiveInternalId;
          plannedActiveWindows.push({
            classId: currentClassId,
            studentUserId: user.id,
            teacherId: cls.teacherId,
            schoolId: resolvedSchoolId === effectiveInternalId && !internalSchool ? null : resolvedSchoolId,
            joinedAt,
          });
          activeWindowByStudent.set(user.id, { id: '__planned__', classId: currentClassId, joinedAt });
          existingWindowKeys.add(`${currentClassId}:${user.id}`);
        }

        const existingLinks = await tx.ilabIdentityLink.findMany({
          select: { id: true, providerAccountId: true, pairingMethod: true, claimedName: true },
        });
        const existingLinkSet = new Set(existingLinks.map((l) => l.providerAccountId));
        const ilabSessionByProviderId = new Map<string, string | null>();
        for (const user of users) {
          for (const account of user.accounts) {
            if (account.provider === 'ilab-x') {
              ilabSessionByProviderId.set(account.providerAccountId, account.session_state ?? null);
            }
          }
        }
        const linksToClearUnverifiedClaimedName: string[] = [];
        for (const link of existingLinks) {
          if (link.pairingMethod === 'backfill' && link.claimedName?.trim()) {
            const parsed = parseIlabSessionState(ilabSessionByProviderId.get(link.providerAccountId) ?? null);
            if (!parsed.explicitNameVerified || parsed.explicitDisplayName !== link.claimedName.trim()) {
              linksToClearUnverifiedClaimedName.push(link.id);
            }
          }
        }

        const plannedIlabLinks: Array<{
          userId: string;
          appId: string;
          ilabUsername: string;
          providerAccountId: string;
          matchedSchoolId: string | null;
          claimedSchoolName: string | null;
          claimedName: string | null;
          claimedStudentNo: string | null;
        }> = [];

        for (const user of users) {
          for (const account of user.accounts) {
            if (account.provider !== 'ilab-x') continue;
            if (existingLinkSet.has(account.providerAccountId)) continue;
            const { appId, ilabUsername } = splitProviderAccountId(account.providerAccountId);
            const claims = parseIlabSessionState(account.session_state);
            const matchedSchool = claims.school
              ? schoolByNameLower.get(claims.school.toLowerCase())
              : undefined;
            // P0-3：仅记录上游 session_state 中显式标记为可信声明的姓名与学号，绝不用展示回退值填充 claimedName/claimedStudentNo
            plannedIlabLinks.push({
              userId: user.id,
              appId,
              ilabUsername,
              providerAccountId: account.providerAccountId,
              matchedSchoolId: matchedSchool?.id ?? userSchoolMap.get(user.id) ?? null,
              claimedSchoolName: claims.school,
              claimedName: claims.explicitDisplayName,
              claimedStudentNo: claims.studentNumber,
            });
            existingLinkSet.add(account.providerAccountId);
          }
        }

        const missingArchivedAtClasses = [...missingArchivedAtClassesMap.entries()].map(
          ([classId, reason]) => ({ classId, reason }),
        );

        const summary: BackfillPlanSummary = {
          createInternalSchool,
          updateUsersCount: plannedUserUpdates.length,
          blankEmployeeNumbersCleaned,
          updateClassesCount: plannedClassUpdates.length,
          createActiveWindowsCount: plannedActiveWindows.length,
          createArchivedClassWindowsCount,
          createHistoricalWindowsCount: plannedHistoricalWindows.length,
          repairedActiveWindowJoinedAtCount: repairedActiveWindowJoinedAts.length,
          repairedClosedWindowBoundsCount: repairedClosedWindowBounds.length,
          repairedIncompleteSnapshotsCount: incompleteSnapshotWindows.length + archivedActiveWindowsToClose.length + repairedClosedWindowBounds.length,
          createIlabLinksCount: plannedIlabLinks.length,
          cleanedUnverifiedIlabClaimedNamesCount: linksToClearUnverifiedClaimedName.length,
          malformedLegacyIds,
          loginNameCollisions,
          duplicateEmployeeNumbers,
          unloginableUsers,
          missingArchivedAtClasses,
          overlappingHistoricalSkipped,
          overlappingHistoricalDetails,
        };

        if (hasBlockingPlanConflicts(summary)) {
          const invariants = await computeInvariants(tx);
          if (mode === 'apply') {
            throw new BackfillInvariantError('preflight-conflict-detected', invariants, summary);
          }
          return {
            status: 'violation',
            mode,
            summary,
            invariants,
          };
        }

        if (mode === 'apply') {
          for (const update of plannedUserUpdates) {
            await tx.user.update({
              where: { id: update.userId },
              data: {
                ...(update.schoolId ? { schoolId: update.schoolId } : {}),
                ...(update.authTrack ? { authTrack: update.authTrack } : {}),
                ...(update.loginName ? { loginName: update.loginName } : {}),
                ...(update.clearBlankEmployeeNumber ? { employeeNumber: null } : {}),
              },
            });
          }

          for (const update of plannedClassUpdates) {
            await tx.class.update({
              where: { id: update.classId },
              data: { schoolId: update.schoolId },
            });
          }

          for (const repair of repairedActiveWindowJoinedAts) {
            await tx.classEnrollmentWindow.update({
              where: { id: repair.id },
              data: { joinedAt: repair.newJoinedAt },
            });
          }

          for (const stale of archivedActiveWindowsToClose) {
            const closed = await tx.classEnrollmentWindow.update({
              where: { id: stale.id },
              data: {
                status: ClassEnrollmentStatus.GRADUATED,
                joinedAt: stale.joinedAt,
                leftAt: stale.leftAt,
                endedReason: 'backfill-archived-class',
              },
            });
            await freezeStudentClassWindowSnapshot(tx, closed, stale.leftAt, { mode: 'historical-rebuild' });
            await tx.studentProfile.updateMany({
              where: { userId: stale.studentUserId, classId: stale.classId },
              data: { classId: null, className: null },
            });
          }

          for (const boundRepair of repairedClosedWindowBounds) {
            const updatedWin = await tx.classEnrollmentWindow.update({
              where: { id: boundRepair.id },
              data: {
                joinedAt: boundRepair.joinedAt,
                leftAt: boundRepair.leftAt,
              },
            });
            await freezeStudentClassWindowSnapshot(tx, updatedWin, boundRepair.leftAt, { mode: 'historical-rebuild' });
          }

          for (const win of incompleteSnapshotWindows) {
            await freezeStudentClassWindowSnapshot(tx, win, win.leftAt, { mode: 'historical-rebuild' });
          }

          for (const hist of plannedHistoricalWindows) {
            const win = await tx.classEnrollmentWindow.create({
              data: {
                classId: hist.classId,
                studentUserId: hist.studentUserId,
                teacherId: hist.teacherId,
                schoolId: hist.schoolId,
                status: hist.status,
                joinedAt: hist.joinedAt,
                leftAt: hist.leftAt,
                endedReason: hist.endedReason,
                endedById: null,
              },
            });
            await freezeStudentClassWindowSnapshot(tx, win, hist.leftAt, { mode: 'historical-rebuild' });
            if (hist.clearArchivedProfileClassId) {
              await tx.studentProfile.updateMany({
                where: { userId: hist.studentUserId, classId: hist.classId },
                data: { classId: null, className: null },
              });
            }
          }

          if (plannedActiveWindows.length > 0) {
            await tx.classEnrollmentWindow.createMany({
              data: plannedActiveWindows.map((w) => ({
                classId: w.classId,
                studentUserId: w.studentUserId,
                teacherId: w.teacherId,
                schoolId: w.schoolId,
                status: ClassEnrollmentStatus.ACTIVE,
                joinedAt: w.joinedAt,
                leftAt: null,
                endedReason: null,
                endedById: null,
              })),
            });
          }

          if (linksToClearUnverifiedClaimedName.length > 0) {
            await tx.ilabIdentityLink.updateMany({
              where: { id: { in: linksToClearUnverifiedClaimedName } },
              data: { claimedName: null },
            });
          }

          if (plannedIlabLinks.length > 0) {
            await tx.ilabIdentityLink.createMany({
              data: plannedIlabLinks.map((link) => ({
                userId: link.userId,
                appId: link.appId,
                ilabUsername: link.ilabUsername,
                providerAccountId: link.providerAccountId,
                matchedSchoolId: link.matchedSchoolId,
                claimedSchoolName: link.claimedSchoolName,
                claimedName: link.claimedName,
                claimedStudentNo: link.claimedStudentNo,
                pairingMethod: 'backfill',
              })),
            });
          }
        }

        const invariants = await computeInvariants(tx);

        if (mode === 'apply' && hasInvariantViolations(invariants)) {
          throw new BackfillInvariantError('post-apply-invariant-violation', invariants, summary);
        }

        return {
          status: mode === 'apply' && hasInvariantViolations(invariants) ? 'violation' : 'ok',
          mode,
          summary,
          invariants,
        };
      }, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 30_000,
        timeout: 180_000,
      });
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error
        ? (error as { code?: unknown }).code
        : undefined;
      if (code === 'P2034' && attempt < attempts - 1) {
        continue;
      }
      throw error;
    }
  }
  throw new BackfillInvariantError('transaction-conflict-retryable');
}

async function main() {
  const mode = parseBackfillArgs(process.argv.slice(2));
  const db = createPrismaClient();
  try {
    const result = await runSchoolIsolationAndSnapshotBackfill(db, mode);
    console.log(JSON.stringify(result, null, 2));
    if (result.status !== 'ok') {
      process.exitCode = 1;
    }
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(JSON.stringify({
      status: 'failed',
      message: error instanceof Error ? error.message : String(error),
      report: error instanceof BackfillInvariantError ? error.report : undefined,
      summary: error instanceof BackfillInvariantError ? error.summary : undefined,
    }));
    process.exitCode = 1;
  });
}
