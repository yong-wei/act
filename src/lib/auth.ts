import { type AuthTrack, UserRole } from '@prisma/client';
import { compare } from 'bcryptjs';
import { getServerSession, type NextAuthOptions } from 'next-auth';
import { cookies } from 'next/headers';
import CredentialsProvider from 'next-auth/providers/credentials';
import KeycloakProvider from 'next-auth/providers/keycloak';
import { ILAB_GRANT_COOKIE_NAME, unsealIlabGrant } from '@/features/ilab/grant-cookie';
import { authorizeActIdentity } from '@/lib/platform-access';
import { resolveLocalPlatformUser } from '@/lib/platform-local-account';
import { sessionProfileCache, sessionRequestDeduplicator } from '@/lib/lru-cache';
import { isDatabaseConnectivityError } from '@/lib/service-availability';

/**
 * 统一身份（platform Keycloak）受控接入（issue-2164 阶段 A）：
 * issuer/client id/secret 三者齐备才启用；未配置时认证行为与现状一致。
 * 正式授权地址 https://auth.adapt-learn.online（DNS 切换前生产保持未配置）。
 */
const platformIssuer = process.env.PLATFORM_OIDC_ISSUER?.trim() ?? '';
const platformClientId = process.env.PLATFORM_OIDC_CLIENT_ID?.trim() ?? '';
const platformClientSecret = process.env.PLATFORM_OIDC_CLIENT_SECRET?.trim() ?? '';
const platformOidcEnabled = Boolean(platformIssuer && platformClientId && platformClientSecret);
const platformOidcEnforced = process.env.PLATFORM_OIDC_ENFORCED === 'true';
const allowLegacyUnprefixedLogin = process.env.ALLOW_LEGACY_UNPREFIXED_LOGIN !== 'false';
const PLATFORM_ACCOUNT_PROVIDER = 'platform';

export const isPlatformOidcEnabled = platformOidcEnabled;

type LocalIdentity = {
  id: string;
  role: UserRole;
  email: string | null;
  name: string | null;
  loginName?: string | null;
  authTrack?: AuthTrack;
  schoolId?: string | null;
  schoolName?: string | null;
  schoolPrefix?: string | null;
  mustChangePassword?: boolean;
};

type CredentialUserRecord = {
  id: string;
  email: string | null;
  name: string | null;
  role: UserRole;
  passwordHash: string | null;
  accountSource?: string | null;
  loginName?: string | null;
  authTrack?: AuthTrack;
  schoolId?: string | null;
  isActive?: boolean;
  mustChangePassword?: boolean;
  school?: {
    id: string;
    name: string;
    prefix: string;
    authTrack: AuthTrack;
    isInternal: boolean;
    isActive: boolean;
  } | null;
};

/** 把本地身份（含 DB 角色）写入认证用户对象——jwt 回调据此生成 token。 */
function applyLocalIdentity(user: unknown, id: string, local: LocalIdentity): void {
  const target = user as {
    id?: string;
    role?: string;
    email?: string | null;
    name?: string | null;
    loginName?: string | null;
    authTrack?: AuthTrack;
    schoolId?: string | null;
    schoolName?: string | null;
    schoolPrefix?: string | null;
    mustChangePassword?: boolean;
  };
  target.id = id;
  target.role = local.role;
  target.email = local.email ?? undefined;
  target.name = local.name ?? undefined;
  if (local.loginName !== undefined) target.loginName = local.loginName;
  if (local.authTrack !== undefined) target.authTrack = local.authTrack;
  if (local.schoolId !== undefined) target.schoolId = local.schoolId;
  if (local.schoolName !== undefined) target.schoolName = local.schoolName;
  if (local.schoolPrefix !== undefined) target.schoolPrefix = local.schoolPrefix;
  if (local.mustChangePassword !== undefined) target.mustChangePassword = local.mustChangePassword;
}

type PrismaModule = typeof import('@/lib/prisma');

async function getPrismaClient(): Promise<PrismaModule['prisma']> {
  const { prisma } = await import('@/lib/prisma');
  return prisma;
}

async function hasMatchingIlabGrant(userId: string): Promise<boolean> {
  const jar = await cookies();
  const grant = unsealIlabGrant(jar.get(ILAB_GRANT_COOKIE_NAME)?.value);
  if (!grant || grant.userId !== userId) return false;
  return !grant.bypass || process.env.NODE_ENV !== 'production';
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    ...(platformOidcEnabled
      ? [
          KeycloakProvider({
            clientId: platformClientId,
            clientSecret: platformClientSecret,
            issuer: platformIssuer,
            idToken: true,
          }),
        ]
      : []),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: '登录名/学号/工号', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const identifier = credentials?.email?.trim();
        const password = credentials?.password;

        if (!identifier || !password) {
          return null;
        }

        const normalizedIdentifier = identifier.toLowerCase();
        const prisma = await getPrismaClient();

        const schoolInclude = {
          school: {
            select: {
              id: true,
              name: true,
              prefix: true,
              authTrack: true,
              isInternal: true,
              isActive: true,
            },
          },
        } as const;

        let user = await prisma.user.findFirst({
          where: { loginName: normalizedIdentifier },
          include: schoolInclude,
        }) as CredentialUserRecord | null;

        if (allowLegacyUnprefixedLogin && typeof prisma.user.findMany === 'function') {
          const legacyMatches = await prisma.user.findMany({
            where: {
              AND: [
                { isActive: true },
                { passwordHash: { not: null } },
                { accountSource: { not: 'ILAB' } },
                {
                  OR: [
                    { school: { is: { isInternal: true } } },
                    { schoolId: null },
                  ],
                },
                {
                  OR: [
                    {
                      profile: {
                        is: {
                          studentNumber: { equals: identifier, mode: 'insensitive' },
                        },
                      },
                    },
                    { employeeNumber: { equals: identifier, mode: 'insensitive' } },
                  ],
                },
              ],
            },
            include: schoolInclude,
            take: 2,
          }) as CredentialUserRecord[];

          const legacyList = Array.isArray(legacyMatches) ? legacyMatches : [];
          if (user) {
            // R1 防遮蔽：仅当另一名真实具备旧本地凭据资格的活跃非-ILAB 校内账号也使用该标识时才判歧义拒绝；
            // 绝不让无密码的独立 iLab 展示回退标识阻断外校或校内正常 loginName 登录。
            const conflictingLegacyOwner = legacyList.some((match) => (
              match.id !== user!.id
              && match.isActive !== false
              && Boolean(match.passwordHash)
              && match.accountSource !== 'ILAB'
            ));
            if (conflictingLegacyOwner) {
              return null;
            }
          } else if (legacyList.length === 1) {
            user = legacyList[0] ?? null;
          }
        }

        if (!user || !user.passwordHash) {
          return null;
        }

        if (user.isActive === false || user.school?.isActive === false) {
          return null;
        }

        const isValid = await compare(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        // issue-2164 & R1：收紧模式下已迁移统一身份或校内 CENTRAL_OIDC 用户不再接受本地密码
        // （与密码错误不可区分，不泄露存在性）。
        if (platformOidcEnforced) {
          if (user.authTrack === 'CENTRAL_OIDC') {
            return null;
          }
          const mapped = await prisma.account.count({
            where: { userId: user.id, provider: PLATFORM_ACCOUNT_PROVIDER },
          });
          if (mapped > 0) {
            return null;
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          ...(user.loginName !== undefined ? { loginName: user.loginName } : {}),
          ...(user.authTrack !== undefined ? { authTrack: user.authTrack } : {}),
          ...(user.schoolId !== undefined ? { schoolId: user.schoolId } : {}),
          ...(user.school ? { schoolName: user.school.name, schoolPrefix: user.school.prefix } : {}),
          ...(user.mustChangePassword !== undefined ? { mustChangePassword: user.mustChangePassword } : {}),
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'keycloak' || !profile?.sub) {
        return true;
      }
      const subject = String(profile.sub);
      const decision = await authorizeActIdentity(
        { issuer: platformIssuer, subject },
        fetch,
        { allowSessionRenewal: true },
      );
      if (!decision.allow || !decision.personId) {
        return false;
      }
      const local = await resolveLocalPlatformUser({
        issuer: platformIssuer,
        subject,
        personId: decision.personId,
        sessionVersion: decision.sessionVersion,
        provisioning: decision.actProvisioning,
      });
      if (!local) {
        return false;
      }
      applyLocalIdentity(user, local.id, {
        id: local.id,
        role: local.role,
        email: local.email,
        name: local.name,
        loginName: local.loginName,
        authTrack: local.authTrack,
        schoolId: local.schoolId,
        schoolName: local.school?.name ?? null,
        schoolPrefix: local.school?.prefix ?? null,
        mustChangePassword: local.mustChangePassword,
      });
      Object.assign(user, {
        platformIssuer,
        platformSubject: subject,
        platformPersonId: decision.personId,
        centralSessionVersion: decision.sessionVersion,
      });
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email ?? '';
        token.role = user.role ?? UserRole.STUDENT;
        if (user.loginName !== undefined) token.loginName = user.loginName;
        if (user.authTrack !== undefined) token.authTrack = user.authTrack;
        if (user.schoolId !== undefined) token.schoolId = user.schoolId;
        if (user.schoolName !== undefined) token.schoolName = user.schoolName;
        if (user.schoolPrefix !== undefined) token.schoolPrefix = user.schoolPrefix;
        if (user.mustChangePassword !== undefined) token.mustChangePassword = user.mustChangePassword;
        const central = user as {
          platformIssuer?: string;
          platformSubject?: string;
          platformPersonId?: string;
          centralSessionVersion?: number;
        };
        token.platformIssuer = central.platformIssuer;
        token.platformSubject = central.platformSubject;
        token.platformPersonId = central.platformPersonId;
        token.centralSessionVersion = central.centralSessionVersion;
        delete token.centralAccessDenied;
        delete token.centralAccessUnavailable;
        delete token.accountDisabled;
        delete token.authStateCheckFailed;
      }
      if (token.id) {
        try {
          const prisma = await getPrismaClient();
          if (typeof prisma.user?.findUnique === 'function') {
            const dbUser = await prisma.user.findUnique({
              where: { id: String(token.id) },
              select: {
                isActive: true,
                school: { select: { isActive: true } },
              },
            });
            if (dbUser !== undefined) {
              delete token.authStateCheckFailed;
              if (dbUser === null || dbUser.isActive === false || dbUser.school?.isActive === false) {
                token.accountDisabled = true;
              } else {
                delete token.accountDisabled;
              }
            }
          }
        } catch (error) {
          if (!isDatabaseConnectivityError(error)) {
            throw error;
          }
          // 无法核验账号/学校停用状态时 fail-closed，不放行既有受保护会话；DB 恢复后下次校验自动解除
          token.authStateCheckFailed = true;
        }
      }
      if (
        platformOidcEnforced
        && !token.authStateCheckFailed
        && token.id
        && (!token.platformIssuer || !token.platformSubject)
      ) {
        const prisma = await getPrismaClient();
        const migrated = await prisma.account.count({
          where: { userId: String(token.id), provider: PLATFORM_ACCOUNT_PROVIDER },
        });
        if (migrated > 0) {
          // 已关联统一账号的实验空间学生仍可凭同一账号的已验签实验授权使用标准会话。
          const ilabSession = token.role === UserRole.STUDENT && !token.platformIssuer && !token.platformSubject
            && await hasMatchingIlabGrant(String(token.id));
          token.centralAccessDenied = !ilabSession;
          delete token.centralAccessUnavailable;
        }
      }
      if (token.platformIssuer && token.platformSubject) {
        const decision = await authorizeActIdentity({
          issuer: String(token.platformIssuer),
          subject: String(token.platformSubject),
          sessionVersion: Number(token.centralSessionVersion ?? 0),
        });
        token.centralAccessDenied = !decision.allow;
        token.centralAccessUnavailable = !decision.allow && decision.reason === 'unavailable';
        if (decision.allow) {
          token.centralSessionVersion = decision.sessionVersion;
          token.platformPersonId = decision.personId ?? undefined;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.centralAccessDenied) {
        session.user = undefined as never;
        session.error = token.centralAccessUnavailable ? 'ACT_ACCESS_UNAVAILABLE' : 'ACT_ACCESS_DENIED';
        return session;
      }
      if (token.accountDisabled) {
        session.user = undefined as never;
        session.error = 'ACCOUNT_DISABLED';
        return session;
      }
      if (token.authStateCheckFailed) {
        session.user = undefined as never;
        session.error = 'AUTH_STATE_UNAVAILABLE';
        return session;
      }
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as UserRole) ?? UserRole.STUDENT;
        if (token.loginName !== undefined) session.user.loginName = token.loginName;
        if (token.authTrack !== undefined) session.user.authTrack = token.authTrack;
        if (token.schoolId !== undefined) session.user.schoolId = token.schoolId;
        if (token.schoolName !== undefined) session.user.schoolName = token.schoolName;
        if (token.schoolPrefix !== undefined) session.user.schoolPrefix = token.schoolPrefix;
        if (token.mustChangePassword !== undefined) session.user.mustChangePassword = token.mustChangePassword;

        if (session.user.role !== UserRole.STUDENT) {
          return session;
        }

        const userId = token.id as string;
        const cachedProfile = sessionProfileCache.get(userId);
        let profile = cachedProfile;

        if (!profile) {
          try {
            const fetchedProfile = await sessionRequestDeduplicator.execute(userId, async () => {
              const prisma = await getPrismaClient();
              const fetchedProfile = await prisma.studentProfile.findUnique({
                where: { userId },
                select: {
                  studentNumber: true,
                  classId: true,
                  techScore: true,
                  ethicsScore: true,
                  major: true,
                  className: true,
                },
              });

              if (fetchedProfile) {
                sessionProfileCache.set(userId, fetchedProfile);
              }

              return fetchedProfile;
            });
            profile = fetchedProfile ?? undefined;
          } catch (error) {
            if (isDatabaseConnectivityError(error)) {
              console.error('[auth] student profile enrichment skipped due to database connectivity issue', {
                userId,
                error,
              });
              return session;
            }

            throw error;
          }
        }

        if (profile) {
          session.user.profile = profile;
        }
      }
      return session;
    },
  },
};

export const getServerAuthSession = () => getServerSession(authOptions);
