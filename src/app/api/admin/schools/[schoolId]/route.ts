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
  normalizeSchoolPrefix,
  requireSchoolAdminOrProxy,
} from '@/lib/school-identity';

const updateSchoolSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  prefix: z.string().trim().min(1).max(32).optional(),
  authTrack: z.nativeEnum(AuthTrack).optional(),
  isActive: z.boolean().optional(),
});

class SchoolUpdateConflictError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'SchoolUpdateConflictError';
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ schoolId: string }> },
) {
  const actor = await requireSchoolAdminOrProxy(request);
  if (!actor) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const { schoolId } = await context.params;
  const rawBody = await request.json().catch(() => null);
  const parsed = updateSchoolSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: '请求参数格式无效', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let normalizedRequestedPrefix: string | undefined;
  if (parsed.data.prefix !== undefined) {
    try {
      normalizedRequestedPrefix = normalizeSchoolPrefix(parsed.data.prefix);
    } catch (error) {
      if (error instanceof SchoolIdentityError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
      }
      throw error;
    }
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('act:admin:schools:governance'))`;
      }

      const existing = await tx.school.findUnique({
        where: { id: schoolId },
        include: {
          _count: {
            select: {
              users: true,
              classes: true,
            },
          },
        },
      });
      if (!existing) {
        throw new SchoolUpdateConflictError(404, 'SCHOOL_NOT_FOUND', '学校不存在');
      }

      if (existing.isInternal && parsed.data.authTrack === AuthTrack.LOCAL_CREDENTIALS) {
        throw new SchoolUpdateConflictError(
          409,
          'INTERNAL_AUTH_TRACK_LOCKED',
          '校内默认学校必须保持统一身份认证轨道',
        );
      }

      const others = await tx.school.findMany({
        where: { id: { not: schoolId } },
        select: { id: true, code: true, name: true, prefix: true },
      });

      if (parsed.data.name !== undefined) {
        const lowerName = parsed.data.name.toLowerCase();
        if (others.some((item) => item.name.toLowerCase() === lowerName)) {
          throw new SchoolUpdateConflictError(
            409,
            'SCHOOL_NAME_EXISTS',
            `学校名称 "${parsed.data.name}" 已存在`,
          );
        }
        if (
          others.some(
            (item) =>
              item.code.toLowerCase() === lowerName
              || item.prefix.toLowerCase() === lowerName,
          )
        ) {
          throw new SchoolUpdateConflictError(
            409,
            'SCHOOL_IDENTIFIER_AMBIGUITY',
            '学校名称与已有学校代码或前缀存在跨字段冲突',
          );
        }
      }

      let nextPrefix: string | undefined;
      if (normalizedRequestedPrefix !== undefined && normalizedRequestedPrefix !== existing.prefix) {
        if (existing._count.users > 0 || existing._count.classes > 0) {
          throw new SchoolUpdateConflictError(
            409,
            'PREFIX_LOCKED_BY_USAGE',
            '该学校已有绑定用户或班级，禁止修改前缀',
          );
        }
        const conflict = hasMutualPrefixConflict(
          normalizedRequestedPrefix,
          others.map((item) => item.prefix),
        );
        if (conflict) {
          throw new SchoolUpdateConflictError(
            409,
            'PREFIX_AMBIGUITY_CONFLICT',
            `学校前缀 "${normalizedRequestedPrefix}" 与已有前缀 "${conflict}" 存在互为前缀冲突`,
          );
        }
        if (others.some((item) => item.name.toLowerCase() === normalizedRequestedPrefix)) {
          throw new SchoolUpdateConflictError(
            409,
            'SCHOOL_IDENTIFIER_AMBIGUITY',
            '学校前缀与已有学校名称存在跨字段冲突',
          );
        }
        nextPrefix = normalizedRequestedPrefix;
      }

      const school = await tx.school.update({
        where: { id: schoolId },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(nextPrefix !== undefined ? { prefix: nextPrefix } : {}),
          ...(parsed.data.authTrack !== undefined ? { authTrack: parsed.data.authTrack } : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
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

      const now = new Date().toISOString();
      const ledgerEntry = buildAdminOperationLedgerEntry({
        kind: 'admin-config-save',
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        scope: `admin-schools:update:${school.code}`,
        startedAt: now,
        completedAt: now,
        outcome: 'completed',
        idempotencyKey: buildAdminOperationIdempotencyKey([
          'admin-schools-update',
          school.id,
          school.updatedAt.toISOString(),
          actor.actorId,
        ]),
        rollback: {
          available: false,
          rationale: '可通过再次更新学校配置恢复原值。',
        },
        auditSummary: `更新学校 ${school.name}（active=${school.isActive}, authTrack=${school.authTrack}, prefix=${school.prefix}）`,
        recoveryState: {
          status: 'available',
          action: '如需还原请在学校管理界面重新保存',
        },
      });
      await persistAdminOperationLedger(ledgerEntry, [], tx);
      return school;
    });

    return NextResponse.json({ school: updated });
  } catch (error) {
    if (error instanceof SchoolUpdateConflictError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { error: '学校名称或前缀与其他学校冲突', code: 'SCHOOL_UNIQUE_CONFLICT' },
        { status: 409 },
      );
    }
    throw error;
  }
}
