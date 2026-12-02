import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';

const PRESET_VALUES = ['classic', 'composite', 'predictive', 'blackbox', 'odyssey'] as const;

export const workbenchStatePayloadSchema = z.object({
  scopeKey: z.string().trim().min(1).max(160),
  preset: z.enum(PRESET_VALUES).default('classic'),
  objectId: z.string().trim().min(1).max(160).nullable().optional(),
  taskId: z.string().trim().min(1).max(160).nullable().optional(),
  odysseyLevelId: z.string().trim().min(1).max(160).nullable().optional(),
  layoutConfig: z.record(z.string(), z.unknown()).default({}),
  controllerDraft: z.record(z.string(), z.unknown()).default({}),
  scenarioConfig: z.record(z.string(), z.unknown()).default({}),
  lastRunSummary: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const workbenchSnapshotCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  scopeKey: z.string().trim().min(1).max(160),
  preset: z.enum(PRESET_VALUES).default('classic'),
  objectId: z.string().trim().min(1).max(160).nullable().optional(),
  taskId: z.string().trim().min(1).max(160).nullable().optional(),
  odysseyLevelId: z.string().trim().min(1).max(160).nullable().optional(),
  controllerSpec: z.record(z.string(), z.unknown()),
  metricsSummary: z.record(z.string(), z.unknown()).default({}),
  notes: z.string().max(2000).nullable().optional(),
  pinned: z.boolean().optional(),
});

export const workbenchSnapshotUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    notes: z.string().max(2000).nullable().optional(),
    pinned: z.boolean().optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.notes !== undefined || value.pinned !== undefined,
    { message: '至少需要提供一个可更新字段。' },
  );

export type WorkbenchStateInput = z.infer<typeof workbenchStatePayloadSchema>;
export type WorkbenchSnapshotCreateInput = z.infer<typeof workbenchSnapshotCreateSchema>;
export type WorkbenchSnapshotUpdateInput = z.infer<typeof workbenchSnapshotUpdateSchema>;

export interface ControlWorkbenchStateRecord {
  id: string;
  userId: string;
  scopeKey: string;
  preset: string;
  objectId: string | null;
  taskId: string | null;
  odysseyLevelId: string | null;
  layoutConfig: Record<string, unknown>;
  controllerDraft: Record<string, unknown>;
  scenarioConfig: Record<string, unknown>;
  lastRunSummary: Record<string, unknown> | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ControlWorkbenchSnapshotRecord {
  id: string;
  userId: string;
  name: string;
  scopeKey: string;
  preset: string;
  objectId: string | null;
  taskId: string | null;
  odysseyLevelId: string | null;
  controllerSpec: Record<string, unknown>;
  metricsSummary: Record<string, unknown>;
  notes: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toJsonInput(value: Record<string, unknown>): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function toStateRecord(row: {
  id: string;
  userId: string;
  scopeKey: string;
  preset: string;
  objectId: string | null;
  taskId: string | null;
  odysseyLevelId: string | null;
  layoutConfig: unknown;
  controllerDraft: unknown;
  scenarioConfig: unknown;
  lastRunSummary: unknown;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}): ControlWorkbenchStateRecord {
  return {
    id: row.id,
    userId: row.userId,
    scopeKey: row.scopeKey,
    preset: row.preset,
    objectId: row.objectId,
    taskId: row.taskId,
    odysseyLevelId: row.odysseyLevelId,
    layoutConfig: asRecord(row.layoutConfig),
    controllerDraft: asRecord(row.controllerDraft),
    scenarioConfig: asRecord(row.scenarioConfig),
    lastRunSummary: row.lastRunSummary ? asRecord(row.lastRunSummary) : null,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toSnapshotRecord(row: {
  id: string;
  userId: string;
  name: string;
  scopeKey: string;
  preset: string;
  objectId: string | null;
  taskId: string | null;
  odysseyLevelId: string | null;
  controllerSpec: unknown;
  metricsSummary: unknown;
  notes: string | null;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}): ControlWorkbenchSnapshotRecord {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    scopeKey: row.scopeKey,
    preset: row.preset,
    objectId: row.objectId,
    taskId: row.taskId,
    odysseyLevelId: row.odysseyLevelId,
    controllerSpec: asRecord(row.controllerSpec),
    metricsSummary: asRecord(row.metricsSummary),
    notes: row.notes,
    pinned: row.pinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getControlWorkbenchState(input: {
  userId: string;
  scopeKey: string;
}): Promise<ControlWorkbenchStateRecord | null> {
  const row = await prisma.controlWorkbenchState.findUnique({
    where: {
      userId_scopeKey: {
        userId: input.userId,
        scopeKey: input.scopeKey,
      },
    },
  });
  return row ? toStateRecord(row) : null;
}

export async function upsertControlWorkbenchState(input: {
  userId: string;
  payload: WorkbenchStateInput;
}): Promise<ControlWorkbenchStateRecord> {
  const row = await prisma.controlWorkbenchState.upsert({
    where: {
      userId_scopeKey: {
        userId: input.userId,
        scopeKey: input.payload.scopeKey,
      },
    },
    create: {
      userId: input.userId,
      scopeKey: input.payload.scopeKey,
      preset: input.payload.preset,
      objectId: input.payload.objectId ?? null,
      taskId: input.payload.taskId ?? null,
      odysseyLevelId: input.payload.odysseyLevelId ?? null,
      layoutConfig: toJsonInput(input.payload.layoutConfig),
      controllerDraft: toJsonInput(input.payload.controllerDraft),
      scenarioConfig: toJsonInput(input.payload.scenarioConfig),
      lastRunSummary: input.payload.lastRunSummary
        ? toJsonInput(input.payload.lastRunSummary)
        : Prisma.JsonNull,
    },
    update: {
      preset: input.payload.preset,
      objectId: input.payload.objectId ?? null,
      taskId: input.payload.taskId ?? null,
      odysseyLevelId: input.payload.odysseyLevelId ?? null,
      layoutConfig: toJsonInput(input.payload.layoutConfig),
      controllerDraft: toJsonInput(input.payload.controllerDraft),
      scenarioConfig: toJsonInput(input.payload.scenarioConfig),
      lastRunSummary: input.payload.lastRunSummary
        ? toJsonInput(input.payload.lastRunSummary)
        : Prisma.JsonNull,
      version: { increment: 1 },
    },
  });
  return toStateRecord(row);
}

export async function listControlWorkbenchSnapshots(input: {
  userId: string;
  scopeKey?: string;
}): Promise<ControlWorkbenchSnapshotRecord[]> {
  const rows = await prisma.controlWorkbenchSnapshot.findMany({
    where: {
      userId: input.userId,
      ...(input.scopeKey ? { scopeKey: input.scopeKey } : {}),
    },
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    take: 100,
  });
  return rows.map(toSnapshotRecord);
}

export async function createControlWorkbenchSnapshot(input: {
  userId: string;
  payload: WorkbenchSnapshotCreateInput;
}): Promise<ControlWorkbenchSnapshotRecord> {
  const row = await prisma.controlWorkbenchSnapshot.create({
    data: {
      userId: input.userId,
      name: input.payload.name,
      scopeKey: input.payload.scopeKey,
      preset: input.payload.preset,
      objectId: input.payload.objectId ?? null,
      taskId: input.payload.taskId ?? null,
      odysseyLevelId: input.payload.odysseyLevelId ?? null,
      controllerSpec: toJsonInput(input.payload.controllerSpec),
      metricsSummary: toJsonInput(input.payload.metricsSummary),
      notes: input.payload.notes ?? null,
      pinned: input.payload.pinned ?? false,
    },
  });
  return toSnapshotRecord(row);
}

export async function updateControlWorkbenchSnapshot(input: {
  userId: string;
  snapshotId: string;
  payload: WorkbenchSnapshotUpdateInput;
}): Promise<
  | { status: 'ok'; snapshot: ControlWorkbenchSnapshotRecord }
  | { status: 'not_found' }
  | { status: 'forbidden' }
> {
  const existing = await prisma.controlWorkbenchSnapshot.findUnique({
    where: { id: input.snapshotId },
  });
  if (!existing) {
    return { status: 'not_found' };
  }
  if (existing.userId !== input.userId) {
    return { status: 'forbidden' };
  }
  const updated = await prisma.controlWorkbenchSnapshot.update({
    where: { id: input.snapshotId },
    data: {
      ...(input.payload.name !== undefined ? { name: input.payload.name } : {}),
      ...(input.payload.notes !== undefined ? { notes: input.payload.notes } : {}),
      ...(input.payload.pinned !== undefined ? { pinned: input.payload.pinned } : {}),
    },
  });
  return { status: 'ok', snapshot: toSnapshotRecord(updated) };
}

export async function deleteControlWorkbenchSnapshot(input: {
  userId: string;
  snapshotId: string;
}): Promise<{ status: 'ok' } | { status: 'not_found' } | { status: 'forbidden' }> {
  const existing = await prisma.controlWorkbenchSnapshot.findUnique({
    where: { id: input.snapshotId },
  });
  if (!existing) {
    return { status: 'not_found' };
  }
  if (existing.userId !== input.userId) {
    return { status: 'forbidden' };
  }
  await prisma.controlWorkbenchSnapshot.delete({
    where: { id: input.snapshotId },
  });
  return { status: 'ok' };
}
