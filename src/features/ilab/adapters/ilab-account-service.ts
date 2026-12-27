import { randomBytes } from 'node:crypto';
import { AuthTrack, Prisma, UserRole } from '@prisma/client';
import { encode } from 'next-auth/jwt';
import type { NextResponse } from 'next/server';

import { sessionProfileCache } from '@/lib/lru-cache';
import { prisma } from '@/lib/prisma';
import { isValidMemberId, tryBuildLoginName } from '@/lib/school-identity';
import { initializeUserProgress } from '@/lib/user-sync';

import type { IlabGrantPayload } from '../grant-cookie';
import type { IlabTokenResult, IlabUserProfileClaims } from '../ilab-client';
import { IlabServiceError } from '../service-error';

export const ILAB_ACCOUNT_PROVIDER = 'ilab-x';
export const ACCOUNT_SOURCE_ILAB = 'ILAB';
export const ACCOUNT_SOURCE_PLATFORM = 'PLATFORM';

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export type IlabPairingMethod =
  | 'existing-account-link'
  | 'school-name-student-match'
  | 'independent-created';

export type IlabPairingConflictCode = 'ILAB_PAIRING_CONFLICT' | 'ILAB_PAIRING_AMBIGUOUS';

export class IlabPairingConflictError extends IlabServiceError {
  constructor(
    public readonly code: IlabPairingConflictCode,
    message: string,
  ) {
    super(message, 409);
    this.name = 'IlabPairingConflictError';
  }
}

export class IlabAccountDisabledError extends IlabServiceError {
  constructor(message = '当前账号或所属学校已停用，无法使用实验空间登录。') {
    super(message, 403);
    this.name = 'IlabAccountDisabledError';
  }
}

export interface IlabAuthUserSummary {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  accountSource: string;
  authTrack?: AuthTrack;
  schoolId?: string | null;
  loginName?: string | null;
}

export interface EnsureIlabUserResult {
  user: IlabAuthUserSummary;
  ilabUsername: string;
  created: boolean;
  pairingMethod?: IlabPairingMethod;
}

export function buildIlabProviderAccountId(appId: string, username: string): string {
  return `${appId.trim() || 'default'}:${username.trim()}`;
}

function normalizeClaimText(raw: string | undefined): string {
  return raw ? raw.trim().replace(/\s+/g, ' ') : '';
}

function resolveValidEmail(raw: string | undefined): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!SIMPLE_EMAIL_REGEX.test(normalized) || normalized.length > 180) return null;
  return normalized;
}

function buildSessionStateMetadata(
  username: string,
  displayName: string,
  claims?: IlabUserProfileClaims,
  explicitDisplayName?: string,
): string {
  const verifiedExplicitName = explicitDisplayName?.trim() || null;
  return JSON.stringify({
    username,
    displayName,
    explicitDisplayName: verifiedExplicitName,
    explicitNameVerified: Boolean(verifiedExplicitName),
    school: claims?.school ?? null,
    department: claims?.department ?? null,
    major: claims?.major ?? null,
    className: claims?.className ?? null,
    studentNumber: claims?.studentNumber ?? null,
    phone: claims?.phone ?? null,
    gender: claims?.gender ?? null,
    year: claims?.year ?? null,
    rawAttributes: claims?.rawAttributes ?? {},
    syncedAt: new Date().toISOString(),
  });
}

async function resolveAvailableStudentNumber(
  tx: Prisma.TransactionClient,
  appId: string,
  username: string,
  preferred: string | undefined,
  schoolId?: string | null,
): Promise<string> {
  const candidates = [
    preferred?.trim(),
    username.trim(),
    `ilab-${appId}-${username}`.slice(0, 64),
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    const taken = await tx.studentProfile.findFirst({
      where: {
        studentNumber: candidate,
        ...(schoolId ? { user: { is: { schoolId } } } : {}),
      },
      select: { id: true },
    });
    if (!taken) return candidate;
  }

  return `ilab-${appId}-${username}-${randomBytes(3).toString('hex')}`.slice(0, 64);
}

const ILAB_USER_SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  accountSource: true,
  authTrack: true,
  schoolId: true,
  loginName: true,
  isActive: true,
  school: {
    select: {
      isActive: true,
    },
  },
} as const;

function stripIlabSummary(
  row: IlabAuthUserSummary & { isActive?: boolean; school?: { isActive?: boolean } | null },
): IlabAuthUserSummary {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    accountSource: row.accountSource,
    ...(row.authTrack !== undefined ? { authTrack: row.authTrack } : {}),
    ...(row.schoolId !== undefined ? { schoolId: row.schoolId } : {}),
    ...(row.loginName !== undefined ? { loginName: row.loginName } : {}),
  };
}

function assertIlabUserActive(
  row: { isActive?: boolean; school?: { isActive?: boolean } | null },
): void {
  if (row.isActive === false || row.school?.isActive === false) {
    throw new IlabAccountDisabledError();
  }
}

/** 根据实验空间 token 与附加声明幂等配对已有平台账号，或建立独立实验空间学生账号。 */
export async function ensureIlabPlatformUser(input: {
  appId: string;
  token: IlabTokenResult;
  fromTicket?: boolean;
}): Promise<EnsureIlabUserResult> {
  const appId = input.appId.trim() || (input.token.bypass ? 'dev' : 'default');
  const username = input.token.username.trim();
  if (!username) {
    throw new Error('实验空间未返回有效用户标识，无法建立平台账号。');
  }

  const claims = input.token.profileClaims;
  const resolvedName = (claims?.displayName || input.token.displayName || username).trim().slice(0, 80);
  const claimedSchool = normalizeClaimText(claims?.school);
  const claimedName = claims && claims.hasExplicitDisplayName !== false
    ? normalizeClaimText(claims.displayName)
    : '';
  const claimedStudentNo = claims?.studentNumber?.trim() ?? '';
  const resolvedEmail = resolveValidEmail(claims?.email);
  const resolvedClassName = (
    claims?.className?.trim()
    || (claims?.school ? `${claims.school.trim()}（实验空间）` : '实验空间')
  ).slice(0, 80);
  const resolvedMajor = (claims?.major?.trim() || claims?.department?.trim() || '船舶与海洋工程（实验空间）').slice(0, 80);
  const resolvedYear = String(
    claims?.year && claims.year >= 2000 && claims.year <= 2100
      ? claims.year
      : new Date().getFullYear(),
  );
  const providerAccountId = buildIlabProviderAccountId(appId, username);
  const expiresAtSeconds = input.token.expiresAtMs ? Math.floor(input.token.expiresAtMs / 1000) : null;
  const ticketAccessToken = input.fromTicket && !input.token.bypass ? input.token.accessToken : null;
  const sessionState = buildSessionStateMetadata(username, resolvedName, claims, claimedName);

  const upsertOnce = () => prisma.$transaction(async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`act:ilab:${providerAccountId}`}))`;
    }

    // Step 1: 已有 (provider='ilab-x', providerAccountId) 绑定直接返回原账号，严禁覆盖 accountSource / authTrack
    const existingAccount = await tx.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: ILAB_ACCOUNT_PROVIDER,
          providerAccountId,
        },
      },
      include: {
        user: {
          include: {
            profile: true,
            school: {
              select: { isActive: true },
            },
          },
        },
      },
    });

    if (existingAccount?.user) {
      const current = existingAccount.user;
      assertIlabUserActive(current);
      let nextEmail = current.email;
      if (!nextEmail && resolvedEmail) {
        const occupied = await tx.user.findUnique({
          where: { email: resolvedEmail },
          select: { id: true },
        });
        if (!occupied) {
          nextEmail = resolvedEmail;
        }
      }

      const isPureIlab = current.accountSource === ACCOUNT_SOURCE_ILAB;
      const nextName = isPureIlab
        ? (resolvedName && resolvedName !== current.name ? resolvedName : current.name)
        : (current.name || resolvedName);
      const userPatch: Prisma.UserUpdateInput = {};
      if (nextName !== current.name) userPatch.name = nextName;
      if (nextEmail !== current.email) userPatch.email = nextEmail;

      const updatedUser = Object.keys(userPatch).length > 0
        ? await tx.user.update({
            where: { id: current.id },
            data: userPatch,
            select: ILAB_USER_SUMMARY_SELECT,
          })
        : {
            id: current.id,
            name: current.name,
            email: current.email,
            role: current.role,
            accountSource: current.accountSource,
            authTrack: current.authTrack,
            schoolId: current.schoolId,
            loginName: current.loginName,
          };

      if (current.profile) {
        const profileUpdate: Prisma.StudentProfileUpdateInput = {};
        if (isPureIlab && (!current.profile.className || current.profile.className === '实验空间') && resolvedClassName !== '实验空间') {
          profileUpdate.className = resolvedClassName;
        } else if (!current.profile.className) {
          profileUpdate.className = resolvedClassName;
        }
        if (isPureIlab && (!current.profile.major || current.profile.major.includes('实验空间')) && claims?.major) {
          profileUpdate.major = resolvedMajor;
        } else if (!current.profile.major) {
          profileUpdate.major = resolvedMajor;
        }
        if (!current.profile.year) {
          profileUpdate.year = resolvedYear;
        }
        if (!current.profile.studentNumber) {
          profileUpdate.studentNumber = await resolveAvailableStudentNumber(
            tx,
            appId,
            username,
            claims?.studentNumber,
            current.schoolId,
          );
        }
        if (Object.keys(profileUpdate).length > 0) {
          await tx.studentProfile.update({
            where: { id: current.profile.id },
            data: profileUpdate,
          });
        }
      } else {
        const studentNumber = await resolveAvailableStudentNumber(
          tx,
          appId,
          username,
          claims?.studentNumber,
          current.schoolId,
        );
        await tx.studentProfile.create({
          data: {
            userId: current.id,
            studentNumber,
            className: resolvedClassName,
            major: resolvedMajor,
            year: resolvedYear,
            techScore: 0,
            ethicsScore: 100,
          },
        });
      }

      await tx.account.update({
        where: { id: existingAccount.id },
        data: {
          ...(!existingAccount.access_token || (ticketAccessToken && (existingAccount.expires_at ?? 0) <= (expiresAtSeconds ?? 0))
            ? { expires_at: expiresAtSeconds, ...(ticketAccessToken ? { access_token: ticketAccessToken } : {}) }
            : {}),
          session_state: sessionState,
        },
      });

      if (tx.ilabIdentityLink) {
        await tx.ilabIdentityLink.upsert({
          where: { providerAccountId },
          create: {
            userId: current.id,
            appId,
            ilabUsername: username,
            providerAccountId,
            matchedSchoolId: current.schoolId ?? null,
            claimedSchoolName: claimedSchool || null,
            claimedName: claimedName || null,
            claimedStudentNo: claimedStudentNo || null,
            pairingMethod: 'existing-account-link',
          },
          update: {
            ...(claimedSchool ? { claimedSchoolName: claimedSchool } : {}),
            ...(claimedName ? { claimedName } : {}),
            ...(claimedStudentNo ? { claimedStudentNo } : {}),
          },
        });
      }

      return {
        user: stripIlabSummary(updatedUser),
        ilabUsername: username,
        created: false,
        pairingMethod: 'existing-account-link' as const,
      };
    }

    // 解析学校实体（用于 Step 2 精确配对，及 Step 3 归属学校与前缀登录名；出现多校歧义直接 fail-closed 409）
    type SchoolCandidate = {
      id: string;
      code: string;
      name: string;
      prefix: string;
      authTrack: AuthTrack;
      isInternal: boolean;
      isActive?: boolean;
    };
    let matchedSchool: SchoolCandidate | null = null;
    if (claimedSchool && tx.school) {
      const normalizedClaimedSchool = claimedSchool.toLowerCase();
      let schoolCandidates: SchoolCandidate[] = [];
      if (typeof tx.school.findMany === 'function') {
        const rawCandidates = await tx.school.findMany({
          where: {
            OR: [
              { name: { equals: claimedSchool, mode: 'insensitive' } },
              { code: { equals: claimedSchool, mode: 'insensitive' } },
            ],
          },
          select: {
            id: true,
            code: true,
            name: true,
            prefix: true,
            authTrack: true,
            isInternal: true,
            isActive: true,
          },
          take: 5,
        });
        schoolCandidates = (rawCandidates as SchoolCandidate[]).filter(
          (item) =>
            item.name.trim().toLowerCase() === normalizedClaimedSchool
            || item.code.trim().toLowerCase() === normalizedClaimedSchool,
        );
      } else if (typeof tx.school.findFirst === 'function') {
        const one = await tx.school.findFirst({
          where: {
            OR: [
              { name: { equals: claimedSchool, mode: 'insensitive' } },
              { code: { equals: claimedSchool, mode: 'insensitive' } },
            ],
          },
          select: {
            id: true,
            code: true,
            name: true,
            prefix: true,
            authTrack: true,
            isInternal: true,
            isActive: true,
          },
        });
        if (one) schoolCandidates = [one as SchoolCandidate];
      }

      const distinctSchools = new Map(schoolCandidates.map((item) => [item.id, item]));
      if (distinctSchools.size > 1) {
        throw new IlabPairingConflictError(
          'ILAB_PAIRING_AMBIGUOUS',
          '匹配到多个同名或同代码学校，无法自动配对，请联系管理员核查。',
        );
      }
      matchedSchool = [...distinctSchools.values()][0] ?? null;
    }

    // Step 2: 三要素（学校 + 姓名 + 学号）均非空且学校命中时执行唯一配对检测
    if (matchedSchool && claimedName && claimedStudentNo && typeof tx.user.findMany === 'function') {
      if (typeof tx.$executeRaw === 'function') {
        const pairKey = `act:ilab:pair:${matchedSchool.id}:${claimedStudentNo.toLowerCase()}`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${pairKey}))`;
      }

      const matches = await tx.user.findMany({
        where: {
          schoolId: matchedSchool.id,
          role: UserRole.STUDENT,
          name: { equals: claimedName, mode: 'insensitive' },
          profile: {
            is: {
              studentNumber: { equals: claimedStudentNo, mode: 'insensitive' },
            },
          },
        },
        include: {
          profile: true,
          school: { select: { isActive: true } },
          accounts: {
            where: { provider: ILAB_ACCOUNT_PROVIDER },
            select: { id: true, providerAccountId: true },
          },
        },
        take: 2,
      });

      if (matches.length > 1) {
        throw new IlabPairingConflictError(
          'ILAB_PAIRING_AMBIGUOUS',
          '匹配到多个同校同名同号学生账号，无法自动配对，请联系管理员核查。',
        );
      }

      if (matches.length === 1) {
        const matchedUser = matches[0]!;
        assertIlabUserActive({
          isActive: matchedUser.isActive,
          school: { isActive: matchedSchool.isActive ?? matchedUser.school?.isActive },
        });
        const conflictingAccounts = matchedUser.accounts?.some(
          (account) => account.providerAccountId !== providerAccountId,
        ) || (
          typeof tx.account.findFirst === 'function'
            ? Boolean(await tx.account.findFirst({
                where: {
                  userId: matchedUser.id,
                  provider: ILAB_ACCOUNT_PROVIDER,
                  providerAccountId: { not: providerAccountId },
                },
                select: { id: true },
              }))
            : false
        );

        if (conflictingAccounts) {
          throw new IlabPairingConflictError(
            'ILAB_PAIRING_CONFLICT',
            '该平台账号已绑定其他实验空间账号，请使用原实验空间账号登录或联系管理员处理。',
          );
        }

        // 仅绑定 ilab-x Account 与 IlabIdentityLink，严禁修改 accountSource/authTrack/schoolId/loginName/passwordHash/班级关系
        await tx.account.create({
          data: {
            userId: matchedUser.id,
            type: 'oauth',
            provider: ILAB_ACCOUNT_PROVIDER,
            providerAccountId,
            expires_at: expiresAtSeconds,
            ...(ticketAccessToken ? { access_token: ticketAccessToken } : {}),
            session_state: sessionState,
          },
        });

        if (tx.ilabIdentityLink) {
          await tx.ilabIdentityLink.upsert({
            where: { providerAccountId },
            create: {
              userId: matchedUser.id,
              appId,
              ilabUsername: username,
              providerAccountId,
              matchedSchoolId: matchedSchool.id,
              claimedSchoolName: claimedSchool,
              claimedName,
              claimedStudentNo,
              pairingMethod: 'school-name-student-match',
            },
            update: {
              userId: matchedUser.id,
              matchedSchoolId: matchedSchool.id,
              claimedSchoolName: claimedSchool,
              claimedName,
              claimedStudentNo,
              pairingMethod: 'school-name-student-match',
            },
          });
        }

        return {
          user: {
            id: matchedUser.id,
            name: matchedUser.name,
            email: matchedUser.email,
            role: matchedUser.role,
            accountSource: matchedUser.accountSource,
            authTrack: matchedUser.authTrack,
            schoolId: matchedUser.schoolId,
            loginName: matchedUser.loginName,
          },
          ilabUsername: username,
          created: false,
          pairingMethod: 'school-name-student-match' as const,
        };
      }
    }

    // Step 3: 未匹配到或三要素不完整时，建立独立 iLab 学生账号（停用学校不归属、不生成前缀登录名）
    // 纳入学校治理共享锁并在锁内重验实时学校状态与前缀，避免与管理员修改前缀/停用学校并发竞态
    if (matchedSchool && typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext('act:admin:schools:governance'))`;
    }
    let activeMatchedSchool: typeof matchedSchool = null;
    if (matchedSchool) {
      if (typeof tx.school?.findUnique === 'function') {
        const liveSchool = await tx.school.findUnique({
          where: { id: matchedSchool.id },
          select: { id: true, name: true, code: true, prefix: true, authTrack: true, isInternal: true, isActive: true },
        });
        if (liveSchool === undefined) {
          activeMatchedSchool = matchedSchool.isActive !== false ? matchedSchool : null;
        } else if (liveSchool && liveSchool.isActive !== false) {
          activeMatchedSchool = liveSchool;
        }
      } else if (matchedSchool.isActive !== false) {
        activeMatchedSchool = matchedSchool;
      }
    }
    let safeEmail: string | null = null;
    if (resolvedEmail) {
      const occupied = await tx.user.findUnique({
        where: { email: resolvedEmail },
        select: { id: true },
      });
      if (!occupied) safeEmail = resolvedEmail;
    }

    let safeLoginName: string | null = null;
    if (activeMatchedSchool && claimedStudentNo && isValidMemberId(claimedStudentNo)) {
      const candidateLoginName = tryBuildLoginName(activeMatchedSchool.prefix, claimedStudentNo);
      if (candidateLoginName) {
        const occupiedLogin = await tx.user.findUnique({
          where: { loginName: candidateLoginName },
          select: { id: true },
        });
        if (!occupiedLogin) {
          safeLoginName = candidateLoginName;
        }
      }
    }

    const studentNumber = await resolveAvailableStudentNumber(
      tx,
      appId,
      username,
      claims?.studentNumber,
      activeMatchedSchool?.id ?? null,
    );
    const createdUser = await tx.user.create({
      data: {
        name: resolvedName,
        email: safeEmail,
        role: UserRole.STUDENT,
        accountSource: ACCOUNT_SOURCE_ILAB,
        authTrack: AuthTrack.LOCAL_CREDENTIALS,
        schoolId: activeMatchedSchool?.id ?? null,
        loginName: safeLoginName,
        passwordHash: null,
        profile: {
          create: {
            studentNumber,
            className: resolvedClassName,
            major: resolvedMajor,
            year: resolvedYear,
            techScore: 0,
            ethicsScore: 100,
          },
        },
        accounts: {
          create: {
            type: 'oauth',
            provider: ILAB_ACCOUNT_PROVIDER,
            providerAccountId,
            expires_at: expiresAtSeconds,
            ...(ticketAccessToken ? { access_token: ticketAccessToken } : {}),
            session_state: sessionState,
          },
        },
      },
      select: ILAB_USER_SUMMARY_SELECT,
    });

    if (tx.ilabIdentityLink) {
      await tx.ilabIdentityLink.create({
        data: {
          userId: createdUser.id,
          appId,
          ilabUsername: username,
          providerAccountId,
          matchedSchoolId: activeMatchedSchool?.id ?? null,
          claimedSchoolName: claimedSchool || null,
          claimedName: claimedName || null,
          claimedStudentNo: claimedStudentNo || null,
          pairingMethod: 'independent-created',
        },
      });
    }

    return {
      user: stripIlabSummary(createdUser),
      ilabUsername: username,
      created: true,
      pairingMethod: 'independent-created' as const,
    };
  });

  let result: EnsureIlabUserResult;
  try {
    result = await upsertOnce();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      result = await upsertOnce();
    } else {
      throw error;
    }
  }

  sessionProfileCache.delete(result.user.id);
  await initializeUserProgress(result.user.id).catch(() => undefined);
  return result;
}

/** 当仅持有已验签的 iLab HttpOnly Grant Cookie 时，查找或补建对应的平台/实验空间账号（不覆盖既有账号来源）。 */
export async function ensureIlabUserFromGrant(grant: IlabGrantPayload): Promise<EnsureIlabUserResult> {
  if (grant.userId) {
    const existing = await prisma.user.findUnique({
      where: { id: grant.userId },
      select: ILAB_USER_SUMMARY_SELECT,
    });
    if (existing) {
      assertIlabUserActive(existing);
      return { user: stripIlabSummary(existing), ilabUsername: grant.username, created: false };
    }
  }

  return ensureIlabPlatformUser({
    appId: grant.appId,
    token: {
      accessToken: grant.accessToken,
      username: grant.username,
      displayName: grant.displayName,
      expiresAtMs: grant.expiresAtMs,
      bypass: grant.bypass,
    },
  });
}

export function resolveNextAuthSessionCookieConfig(request?: Request): {
  cookieName: string;
  secure: boolean;
} {
  let requestHttps = false;
  if (request?.url) {
    try {
      requestHttps = new URL(request.url).protocol === 'https:';
    } catch {
      requestHttps = false;
    }
  }
  const nextAuthUrl = process.env.NEXTAUTH_URL?.trim();
  const useSecureCookies = nextAuthUrl
    ? nextAuthUrl.startsWith('https://')
    : Boolean(process.env.VERCEL) || requestHttps;

  return {
    cookieName: useSecureCookies ? '__Secure-next-auth.session-token' : 'next-auth.session-token',
    secure: useSecureCookies,
  };
}

/** 为自动建立/同步/配对的实验空间用户在响应上种下标准 NextAuth JWT Cookie，使平台 API 与控灵助教生效。 */
export async function applyIlabNextAuthSessionCookie(
  response: NextResponse,
  user: Pick<IlabAuthUserSummary, 'id' | 'name' | 'email' | 'role'>
    & Partial<Pick<IlabAuthUserSummary, 'loginName' | 'authTrack' | 'schoolId'>>,
  request?: Request,
): Promise<NextResponse> {
  const secret = process.env.NEXTAUTH_SECRET?.trim()
    || (process.env.NODE_ENV !== 'production' ? 'act-nextauth-dev-fallback-secret' : '');
  if (!secret) {
    console.warn('[ilab] NEXTAUTH_SECRET 未配置，无法签发实验空间用户登录态 Cookie');
    return response;
  }

  const jwt = await encode({
    token: {
      sub: user.id,
      id: user.id,
      name: user.name ?? undefined,
      email: user.email ?? '',
      role: user.role,
      ...(user.loginName !== undefined ? { loginName: user.loginName } : {}),
      ...(user.authTrack !== undefined ? { authTrack: user.authTrack } : {}),
      ...(user.schoolId !== undefined ? { schoolId: user.schoolId } : {}),
    },
    secret,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  const { cookieName, secure } = resolveNextAuthSessionCookieConfig(request);
  response.cookies.set(cookieName, jwt, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
