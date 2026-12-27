import { confirmActLocalAccount, platformAccountId, type ActProvisioning } from '@/lib/platform-access';
import { tryBuildLoginName } from '@/lib/school-identity';

const PROVIDER = 'platform';
const LOCAL_USER = {
  id: true,
  role: true,
  email: true,
  name: true,
  platformRoleVersion: true,
  loginName: true,
  authTrack: true,
  schoolId: true,
  isActive: true,
  mustChangePassword: true,
  school: {
    select: {
      name: true,
      prefix: true,
      isActive: true,
    },
  },
} as const;

function normalizeIdentityName(value: string | null | undefined): string {
  return value ? value.trim().replace(/\s+/g, ' ').toLowerCase() : '';
}

export async function resolveLocalPlatformUser(input: {
  issuer: string;
  subject: string;
  personId: string;
  sessionVersion: number;
  provisioning?: ActProvisioning;
}) {
  const { prisma } = await import('@/lib/prisma');
  const { issuer, subject, personId, sessionVersion, provisioning } = input;
  const providerAccountId = platformAccountId(issuer, subject);
  const localUserId = provisioning?.localUserId;
  const user = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`act:platform-account:${personId}`}))`;
    const accounts = await tx.account.findMany({
      where: {
        provider: PROVIDER,
        OR: [
          { providerAccountId: { in: [providerAccountId, subject] } },
          { session_state: personId },
          ...(localUserId ? [{ userId: localUserId }] : []),
        ],
      },
      select: { id: true, userId: true, providerAccountId: true, session_state: true },
    });
    const mappedUserId = localUserId ?? accounts[0]?.userId;
    if (accounts.some((account) => account.userId !== mappedUserId
      || (account.session_state
        ? account.session_state !== personId
        : ![providerAccountId, subject].includes(account.providerAccountId)))) return null;

    const internalSchool = tx.school
      ? await tx.school.findFirst({
          where: { isInternal: true },
          select: { id: true, prefix: true },
        })
      : null;

    let local = mappedUserId
      ? await tx.user.findUnique({ where: { id: mappedUserId }, select: LOCAL_USER })
      : null;
    if (local && (local.isActive === false || local.school?.isActive === false)) {
      return null;
    }
    const override = provisioning?.overrideRole;

    if (!local) {
      if (mappedUserId || !provisioning) return null;

      // R3/R4：仅允许依据权威学号绑定校内预先批量建号（CENTRAL_OIDC）或经显式三要素核验的同校 iLab 学生（无 platform 映射），
      // 严禁按回退 username、仅按姓名或跨校学号自动并号。
      if (
        provisioning.rosterKind === 'student'
        && provisioning.studentNumbers.length === 1
        && internalSchool
        && typeof tx.user.findMany === 'function'
      ) {
        const targetStudentNo = provisioning.studentNumbers[0];
        const expectedName = normalizeIdentityName(provisioning.displayName);

        // 1) 优先匹配校内教师/管理员预建的 CENTRAL_OIDC 平台学生账号
        const preprovisionedCentral = await tx.user.findMany({
          where: {
            schoolId: internalSchool.id,
            role: 'STUDENT',
            accountSource: 'PLATFORM',
            authTrack: 'CENTRAL_OIDC',
            accounts: { none: { provider: PROVIDER } },
            profile: { is: { studentNumber: { in: [targetStudentNo] } } },
          },
          select: LOCAL_USER,
          take: 2,
        });
        if (preprovisionedCentral.length > 1) return null;

        // 2) 仅当独立 iLab 账号存在可信显式 IlabIdentityLink 三要素（学校 + 显式学号 + 可信显式姓名）时才允许认领
        let ilabCandidate: (typeof preprovisionedCentral)[number] | null = null;
        if (preprovisionedCentral.length === 0 && expectedName && typeof tx.ilabIdentityLink?.findMany === 'function') {
          const links = await tx.ilabIdentityLink.findMany({
            where: {
              matchedSchoolId: internalSchool.id,
              claimedStudentNo: { equals: targetStudentNo, mode: 'insensitive' },
              user: {
                is: {
                  schoolId: internalSchool.id,
                  role: 'STUDENT',
                  accountSource: 'ILAB',
                  accounts: { none: { provider: PROVIDER } },
                },
              },
            },
            select: {
              userId: true,
              providerAccountId: true,
              ilabUsername: true,
              pairingMethod: true,
              claimedName: true,
              claimedStudentNo: true,
              user: { select: LOCAL_USER },
            },
            take: 5,
          });
          const distinctMatches = new Map<string, (typeof preprovisionedCentral)[number]>();
          for (const link of links) {
            if (!link.claimedStudentNo?.trim()) continue;
            const normalizedClaimedName = normalizeIdentityName(link.claimedName);
            if (!normalizedClaimedName || normalizedClaimedName !== expectedName) continue;
            // 若该链接来自回填或缺少明确来源，必须核验对应 ilab-x Account.session_state 存在 explicitNameVerified 标记
            if (link.pairingMethod === 'backfill' || normalizedClaimedName === normalizeIdentityName(link.ilabUsername)) {
              const ilabAcc = link.providerAccountId && typeof tx.account?.findUnique === 'function'
                ? await tx.account.findUnique({
                    where: {
                      provider_providerAccountId: {
                        provider: 'ilab-x',
                        providerAccountId: link.providerAccountId,
                      },
                    },
                    select: { session_state: true },
                  })
                : null;
              let verifiedExplicit = false;
              if (ilabAcc?.session_state) {
                try {
                  const parsed = JSON.parse(ilabAcc.session_state) as Record<string, unknown>;
                  if (
                    parsed.explicitNameVerified === true
                    && typeof parsed.explicitDisplayName === 'string'
                    && normalizeIdentityName(parsed.explicitDisplayName) === expectedName
                  ) {
                    verifiedExplicit = true;
                  }
                } catch {
                  verifiedExplicit = false;
                }
              }
              if (!verifiedExplicit) continue;
            }
            if (link.user) {
              distinctMatches.set(link.user.id, link.user);
            }
          }
          if (distinctMatches.size > 1) return null;
          if (distinctMatches.size === 1) {
            ilabCandidate = [...distinctMatches.values()][0] ?? null;
          }
        }

        const candidate = preprovisionedCentral[0] ?? ilabCandidate;
        if (candidate) {
          if (candidate.isActive === false || candidate.school?.isActive === false) {
            return null;
          }
          const computedLogin = candidate.loginName
            ?? tryBuildLoginName(internalSchool.prefix, targetStudentNo);
          const loginCollision = computedLogin && !candidate.loginName
            ? await tx.user.findFirst({
                where: { loginName: computedLogin, id: { not: candidate.id } },
                select: { id: true },
              })
            : null;
          local = await tx.user.update({
            where: { id: candidate.id },
            data: {
              authTrack: 'CENTRAL_OIDC',
              passwordHash: null,
              mustChangePassword: false,
              ...(computedLogin && !candidate.loginName && !loginCollision ? { loginName: computedLogin } : {}),
            },
            select: LOCAL_USER,
          });
        }
      }

      if (!local) {
        const legacyUser = await tx.user.findFirst({
          where: {
            ...(internalSchool ? { OR: [{ schoolId: internalSchool.id }, { schoolId: null }] } : {}),
            AND: [
              {
                OR: [
                  { employeeNumber: { in: provisioning.staffNumbers } },
                  { profile: { is: { studentNumber: { in: provisioning.studentNumbers } } } },
                ],
              },
            ],
          },
          select: { id: true },
        });
        if (legacyUser) return null;
        const role = override ?? provisioning.initialRole;
        const singleStaffNo = role === 'TEACHER' && provisioning.rosterKind === 'teacher' && provisioning.staffNumbers.length === 1
          ? provisioning.staffNumbers[0]
          : null;
        const singleStudentNo = role === 'STUDENT' && provisioning.rosterKind === 'student' && provisioning.studentNumbers.length === 1
          ? provisioning.studentNumbers[0]
          : null;
        const rawMemberId = singleStaffNo ?? singleStudentNo;
        const candidateLoginName = internalSchool && rawMemberId
          ? tryBuildLoginName(internalSchool.prefix, rawMemberId)
          : null;
        const loginTaken = candidateLoginName
          ? await tx.user.findFirst({ where: { loginName: candidateLoginName }, select: { id: true } })
          : null;

        local = await tx.user.create({
          data: {
            name: provisioning.displayName,
            role,
            platformRoleVersion: override ? sessionVersion : null,
            ...(internalSchool ? { schoolId: internalSchool.id } : {}),
            authTrack: 'CENTRAL_OIDC',
            passwordHash: null,
            ...(candidateLoginName && !loginTaken ? { loginName: candidateLoginName } : {}),
            ...(singleStaffNo ? { employeeNumber: singleStaffNo } : {}),
            ...(role === 'STUDENT' ? { profile: { create: {
              studentNumber: singleStudentNo,
            } } } : {}),
          },
          select: LOCAL_USER,
        });
      }
    } else if (local.role !== 'ADMIN' && override) {
      if ((local.platformRoleVersion ?? -1) > sessionVersion) return null;
      if (local.role !== override || local.platformRoleVersion !== sessionVersion) {
        local = await tx.user.update({
          where: { id: local.id },
          data: {
            role: override,
            platformRoleVersion: sessionVersion,
            ...(override === 'STUDENT' ? { profile: { upsert: { create: {}, update: {} } } } : {}),
          },
          select: LOCAL_USER,
        });
      }
    }

    const existing = accounts.find((account) => account.providerAccountId === providerAccountId)
      ?? accounts.find((account) => account.providerAccountId === subject);
    if (existing) {
      if (existing.providerAccountId !== providerAccountId || existing.session_state !== personId) {
        await tx.account.update({
          where: { id: existing.id },
          data: { providerAccountId, session_state: personId },
        });
      }
    } else {
      await tx.account.create({
        data: { provider: PROVIDER, type: 'oauth', userId: local.id, providerAccountId, session_state: personId },
      });
    }
    return local;
  });
  if (user && provisioning && !localUserId) {
    const confirmed = await confirmActLocalAccount({ issuer, subject, sessionVersion }, user.id);
    if (!confirmed) return null;
  }
  return user;
}
