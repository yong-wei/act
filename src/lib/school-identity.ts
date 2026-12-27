import { timingSafeEqual } from 'node:crypto';
import type { AuthTrack, Prisma } from '@prisma/client';

export const SCHOOL_PREFIX_REGEX = /^[a-z0-9]{2,16}$/;
export const SCHOOL_CODE_REGEX = /^[a-z0-9][a-z0-9-]{1,31}$/;
export const LOCAL_MEMBER_ID_REGEX = /^[A-Za-z0-9.-]{1,48}$/;

export function getDefaultInternalSchoolConfig() {
  const code = (process.env.DEFAULT_INTERNAL_SCHOOL_CODE?.trim().toLowerCase() || 'just');
  const name = (process.env.DEFAULT_INTERNAL_SCHOOL_NAME?.trim() || '江苏科技大学');
  const prefix = (process.env.DEFAULT_INTERNAL_SCHOOL_PREFIX?.trim().toLowerCase() || 'just');
  return { code, name, prefix };
}

export class SchoolIdentityError extends Error {
  constructor(
    public readonly code:
      | 'INVALID_PREFIX'
      | 'INVALID_CODE'
      | 'INVALID_MEMBER_ID'
      | 'UNDERSCORE_FORBIDDEN'
      | 'PREFIX_CONFLICT',
    message: string,
  ) {
    super(message);
    this.name = 'SchoolIdentityError';
  }
}

export function normalizeSchoolPrefix(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (normalized.includes('_')) {
    throw new SchoolIdentityError('UNDERSCORE_FORBIDDEN', '学校前缀禁止包含下划线（_）');
  }
  if (!SCHOOL_PREFIX_REGEX.test(normalized)) {
    throw new SchoolIdentityError('INVALID_PREFIX', '学校前缀必须为 2-16 位小写字母或数字');
  }
  return normalized;
}

export function normalizeSchoolCode(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (!SCHOOL_CODE_REGEX.test(normalized)) {
    throw new SchoolIdentityError('INVALID_CODE', '学校代码必须为 2-32 位小写字母、数字或连字符');
  }
  return normalized;
}

export function isValidSchoolPrefix(prefix: string): boolean {
  return !prefix.includes('_') && SCHOOL_PREFIX_REGEX.test(prefix);
}

export function isValidMemberId(memberId: string): boolean {
  const trimmed = memberId.trim();
  return !trimmed.includes('_') && LOCAL_MEMBER_ID_REGEX.test(trimmed);
}

export function hasMutualPrefixConflict(
  candidatePrefix: string,
  existingPrefixes: readonly string[],
): string | null {
  const candidate = candidatePrefix.trim().toLowerCase();
  for (const rawExisting of existingPrefixes) {
    const existing = rawExisting.trim().toLowerCase();
    if (!existing) continue;
    if (candidate.startsWith(existing) || existing.startsWith(candidate)) {
      return existing;
    }
  }
  return null;
}

export function buildLoginName(prefix: string, memberId: string): string {
  const normalizedPrefix = normalizeSchoolPrefix(prefix);
  const trimmedMemberId = memberId.trim();
  if (trimmedMemberId.includes('_')) {
    throw new SchoolIdentityError('UNDERSCORE_FORBIDDEN', '工号或学号禁止包含下划线（_）');
  }
  if (!LOCAL_MEMBER_ID_REGEX.test(trimmedMemberId)) {
    throw new SchoolIdentityError('INVALID_MEMBER_ID', '工号或学号仅支持 1-48 位字母、数字、点或连字符');
  }
  const loginName = `${normalizedPrefix}${trimmedMemberId.toLowerCase()}`;
  if (loginName.includes('_')) {
    throw new SchoolIdentityError('UNDERSCORE_FORBIDDEN', '登录名禁止包含下划线（_）');
  }
  return loginName;
}

export function tryBuildLoginName(prefix: string, memberId: string): string | null {
  try {
    return buildLoginName(prefix, memberId);
  } catch {
    return null;
  }
}

export function isValidLoginNameForPrefix(loginName: string, prefix: string): boolean {
  if (!loginName || loginName.includes('_') || !isValidSchoolPrefix(prefix)) {
    return false;
  }
  if (!loginName.startsWith(prefix)) {
    return false;
  }
  const remainder = loginName.slice(prefix.length);
  return remainder.length > 0 && /^[a-z0-9.-]+$/.test(remainder);
}

export type SchoolAdminActor = {
  actorId: string;
  actorRole: 'ADMIN' | 'PROXY';
  proxyActor: string | null;
};

function verifyBearerToken(header: string | null, expectedToken: string): boolean {
  const expected = expectedToken.trim();
  const presented = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!expected || !presented) return false;
  const left = Buffer.from(presented);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function requireSchoolAdminOrProxy(request: Request): Promise<SchoolAdminActor | null> {
  const token = process.env.ACT_SCHOOL_PROVISION_TOKEN?.trim() ?? '';
  const authHeader = request.headers.get('authorization');
  if (token && verifyBearerToken(authHeader, token)) {
    const proxyActor = request.headers.get('x-proxy-actor')?.trim().slice(0, 64) || null;
    return {
      actorId: proxyActor ? `proxy:${proxyActor}` : 'school-provision-proxy',
      actorRole: 'PROXY',
      proxyActor,
    };
  }

  const { requireAdminSession } = await import('@/lib/admin');
  const session = await requireAdminSession();
  if (session) {
    return {
      actorId: session.user.id,
      actorRole: 'ADMIN',
      proxyActor: null,
    };
  }

  return null;
}

type SchoolLookupDb = {
  school: {
    findFirst: (args: Prisma.SchoolFindFirstArgs) => Promise<{
      id: string;
      code: string;
      name: string;
      prefix: string;
      authTrack: AuthTrack;
      isInternal: boolean;
      isActive: boolean;
    } | null>;
    create: (args: Prisma.SchoolCreateArgs) => Promise<{
      id: string;
      code: string;
      name: string;
      prefix: string;
      authTrack: AuthTrack;
      isInternal: boolean;
      isActive: boolean;
    }>;
  };
};

export async function ensureDefaultInternalSchool(db: SchoolLookupDb) {
  const existing = await db.school.findFirst({
    where: { isInternal: true },
  });
  if (existing) return existing;

  const defaults = getDefaultInternalSchoolConfig();
  const existingByCodeOrPrefix = await db.school.findFirst({
    where: {
      OR: [
        { code: defaults.code },
        { prefix: defaults.prefix },
        { name: defaults.name },
      ],
    },
  });
  if (existingByCodeOrPrefix) return existingByCodeOrPrefix;

  return db.school.create({
    data: {
      code: defaults.code,
      name: defaults.name,
      prefix: defaults.prefix,
      authTrack: 'CENTRAL_OIDC',
      isInternal: true,
      isActive: true,
    },
  });
}
