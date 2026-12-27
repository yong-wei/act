import { NextResponse, type NextRequest } from 'next/server';
import { AuthTrack, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  buildAdminOperationIdempotencyKey,
  buildAdminOperationLedgerEntry,
} from '@/lib/admin-operation-ledger';
import { persistAdminOperationLedger } from '@/lib/admin-operation-ledger-runtime';
import {
  SchoolIdentityError,
  hasMutualPrefixConflict,
  normalizeSchoolCode,
  normalizeSchoolPrefix,
  requireSchoolAdminOrProxy,
} from '@/lib/school-identity';

const createSchoolSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(1).max(120),
  prefix: z.string().trim().min(1).max(32),
  authTrack: z.nativeEnum(AuthTrack).optional().default(AuthTrack.LOCAL_CREDENTIALS),
  isInternal: z.boolean().optional().default(false),
});

class SchoolCreateConflictError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'SchoolCreateConflictError';
  }
}

export async function GET(request: NextRequest) {
  const actor = await requireSchoolAdminOrProxy(request);
  if (!actor) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const authTrackParam = searchParams.get('authTrack')?.trim().toUpperCase();
  const isActiveParam = searchParams.get('isActive')?.trim().toLowerCase();
  const q = searchParams.get('q')?.trim();

  const where: Prisma.SchoolWhereInput = {};
  if (authTrackParam === 'CENTRAL_OIDC' || authTrackParam === 'LOCAL_CREDENTIALS') {
    where.authTrack = authTrackParam;
  }
  if (isActiveParam === 'true') {
    where.isActive = true;
  } else if (isActiveParam === 'false') {
    where.isActive = false;
  }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { code: { contains: q, mode: 'insensitive' } },
      { prefix: { contains: q, mode: 'insensitive' } },
    ];
  }

  const schools = await prisma.school.findMany({
    where,
    orderBy: [{ isInternal: 'desc' }, { createdAt: 'desc' }],
    include: {
      _count: {
        select: {
          users: true,
          classes: true,
        },
      },
    },
  });

  return NextResponse.json({ schools });
}

export async function POST(request: NextRequest) {
  const actor = await requireSchoolAdminOrProxy(request);
  if (!actor) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = createSchoolSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: '请求参数格式无效', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let normalizedPrefix: string;
  let normalizedCode: string;
  try {
    normalizedPrefix = normalizeSchoolPrefix(parsed.data.prefix);
    normalizedCode = normalizeSchoolCode(parsed.data.code);
  } catch (error) {
    if (error instanceof SchoolIdentityError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
    }
    throw error;
  }

  const effectiveAuthTrack = parsed.data.isInternal
    ? AuthTrack.CENTRAL_OIDC
    : parsed.data.authTrack;

  const assertNoConflicts = (
    existingSchools: Array<{ id: string; code: string; name: string; prefix: string; isInternal: boolean }>,
  ) => {
    if (parsed.data.isInternal && existingSchools.some((item) => item.isInternal)) {
      throw new SchoolCreateConflictError(
        409,
        'INTERNAL_SCHOOL_EXISTS',
        '校内默认学校已存在，不能重复创建多个内部学校',
      );
    }

    if (existingSchools.some((item) => item.code.toLowerCase() === normalizedCode)) {
      throw new SchoolCreateConflictError(
        409,
        'SCHOOL_CODE_EXISTS',
        `学校代码 "${normalizedCode}" 已存在`,
      );
    }

    if (existingSchools.some((item) => item.name.toLowerCase() === parsed.data.name.toLowerCase())) {
      throw new SchoolCreateConflictError(
        409,
        'SCHOOL_NAME_EXISTS',
        `学校名称 "${parsed.data.name}" 已存在`,
      );
    }

    if (
      existingSchools.some(
        (item) =>
          item.code.toLowerCase() === parsed.data.name.toLowerCase()
          || item.name.toLowerCase() === normalizedCode
          || item.prefix.toLowerCase() === parsed.data.name.toLowerCase(),
      )
    ) {
      throw new SchoolCreateConflictError(
        409,
        'SCHOOL_IDENTIFIER_AMBIGUITY',
        '学校名称或代码与已有学校标识发生跨字段冲突，无法保证唯一解析',
      );
    }

    const prefixConflict = hasMutualPrefixConflict(
      normalizedPrefix,
      existingSchools.map((item) => item.prefix),
    );
    if (prefixConflict) {
      throw new SchoolCreateConflictError(
        409,
        'PREFIX_AMBIGUITY_CONFLICT',
        `学校前缀 "${normalizedPrefix}" 与已有前缀 "${prefixConflict}" 存在互为前缀冲突，可能导致无下划线登录名歧义`,
      );
    }
  };

  try {
    const school = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('act:admin:schools:governance'))`;

      const existingSchools = await tx.school.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          prefix: true,
          isInternal: true,
        },
      });
      assertNoConflicts(existingSchools);

      const created = await tx.school.create({
        data: {
          code: normalizedCode,
          name: parsed.data.name,
          prefix: normalizedPrefix,
          authTrack: effectiveAuthTrack,
          isInternal: parsed.data.isInternal,
          isActive: true,
          createdById: actor.actorId,
        },
        include: {
          _count: {
            select: {
              users: true,
              classes: true,
            },
          },
        },
      });

      const postCreateSchools = await tx.school.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          prefix: true,
          isInternal: true,
        },
      });
      assertNoConflicts(postCreateSchools.filter((item) => item.id !== created.id));

      const now = new Date().toISOString();
      const ledgerEntry = buildAdminOperationLedgerEntry({
        kind: 'admin-config-save',
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        scope: `admin-schools:create:${created.code}`,
        startedAt: now,
        completedAt: now,
        outcome: 'completed',
        idempotencyKey: buildAdminOperationIdempotencyKey([
          'admin-schools-create',
          created.id,
          created.prefix,
          actor.actorId,
        ]),
        rollback: {
          available: false,
          rationale: '学校实体创建后可通过停用接口禁用，不自动物理删除。',
        },
        auditSummary: `创建学校 ${created.name}（code=${created.code}, prefix=${created.prefix}, authTrack=${created.authTrack}）`,
        recoveryState: {
          status: 'available',
          action: '可在学校管理中更新状态或名称',
        },
      });
      await persistAdminOperationLedger(ledgerEntry, [], tx);
      return created;
    });

    return NextResponse.json({ school }, { status: 201 });
  } catch (error) {
    if (error instanceof SchoolCreateConflictError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { error: '学校代码、名称或前缀已存在', code: 'SCHOOL_UNIQUE_CONFLICT' },
        { status: 409 },
      );
    }
    throw error;
  }
}
