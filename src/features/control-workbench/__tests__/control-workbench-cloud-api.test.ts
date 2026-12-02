import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getServerAuthSession: vi.fn(),
  stateFindUnique: vi.fn(),
  stateUpsert: vi.fn(),
  snapshotFindMany: vi.fn(),
  snapshotCreate: vi.fn(),
  snapshotFindUnique: vi.fn(),
  snapshotUpdate: vi.fn(),
  snapshotDelete: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    controlWorkbenchState: {
      findUnique: mocks.stateFindUnique,
      upsert: mocks.stateUpsert,
    },
    controlWorkbenchSnapshot: {
      findMany: mocks.snapshotFindMany,
      create: mocks.snapshotCreate,
      findUnique: mocks.snapshotFindUnique,
      update: mocks.snapshotUpdate,
      delete: mocks.snapshotDelete,
    },
  },
}));

import { GET as getState, PUT as putState } from '../../../app/api/control-workbench/state/route';
import { GET as listSnapshots, POST as createSnapshot } from '../../../app/api/control-workbench/snapshots/route';
import {
  DELETE as deleteSnapshot,
  PATCH as patchSnapshot,
} from '../../../app/api/control-workbench/snapshots/[snapshotId]/route';

const now = new Date('2026-12-02T11:30:00.000Z');

describe('control workbench cloud persistence API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests with 401', async () => {
    mocks.getServerAuthSession.mockResolvedValue(null);

    const r1 = await getState(new Request('http://localhost/api/control-workbench/state?scopeKey=classic'));
    const r2 = await putState(
      new Request('http://localhost/api/control-workbench/state', {
        method: 'PUT',
        body: JSON.stringify({ scopeKey: 'classic', preset: 'classic' }),
      }),
    );
    const r3 = await listSnapshots(new Request('http://localhost/api/control-workbench/snapshots'));
    const r4 = await patchSnapshot(
      new Request('http://localhost/api/control-workbench/snapshots/snap-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'updated' }),
      }),
      { params: Promise.resolve({ snapshotId: 'snap-1' }) },
    );

    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
    expect(r4.status).toBe(401);
  });

  it('persists and restores authenticated user state scoped by userId and scopeKey', async () => {
    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'user-a', role: 'STUDENT' } });
    mocks.stateUpsert.mockResolvedValue({
      id: 'state-1',
      userId: 'user-a',
      scopeKey: 'arena:task-ship-roll-comfort',
      preset: 'composite',
      objectId: 'plant-ship-roll-whitebox',
      taskId: 'task-ship-roll-comfort',
      odysseyLevelId: null,
      layoutConfig: { inspectorOpen: true },
      controllerDraft: { kp: 1.6, ki: 0.9, kd: 0.7 },
      scenarioConfig: { preset: 'V1' },
      lastRunSummary: { score: 84.2 },
      version: 2,
      createdAt: now,
      updatedAt: now,
    });
    mocks.stateFindUnique.mockResolvedValue({
      id: 'state-1',
      userId: 'user-a',
      scopeKey: 'arena:task-ship-roll-comfort',
      preset: 'composite',
      objectId: 'plant-ship-roll-whitebox',
      taskId: 'task-ship-roll-comfort',
      odysseyLevelId: null,
      layoutConfig: { inspectorOpen: true },
      controllerDraft: { kp: 1.6, ki: 0.9, kd: 0.7 },
      scenarioConfig: { preset: 'V1' },
      lastRunSummary: { score: 84.2 },
      version: 2,
      createdAt: now,
      updatedAt: now,
    });

    const putRes = await putState(
      new Request('http://localhost/api/control-workbench/state', {
        method: 'PUT',
        body: JSON.stringify({
          scopeKey: 'arena:task-ship-roll-comfort',
          preset: 'composite',
          objectId: 'plant-ship-roll-whitebox',
          taskId: 'task-ship-roll-comfort',
          layoutConfig: { inspectorOpen: true },
          controllerDraft: { kp: 1.6, ki: 0.9, kd: 0.7 },
          scenarioConfig: { preset: 'V1' },
          lastRunSummary: { score: 84.2 },
        }),
      }),
    );
    expect(putRes.status).toBe(200);
    const putPayload = await putRes.json();
    expect(putPayload.state.userId).toBe('user-a');
    expect(putPayload.state.version).toBe(2);

    const getRes = await getState(
      new Request('http://localhost/api/control-workbench/state?scopeKey=arena%3Atask-ship-roll-comfort'),
    );
    expect(getRes.status).toBe(200);
    const getPayload = await getRes.json();
    expect(getPayload.state.controllerDraft).toEqual({ kp: 1.6, ki: 0.9, kd: 0.7 });
  });

  it('creates snapshots and rejects cross-user PATCH/DELETE with 403 and missing with 404', async () => {
    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'user-a', role: 'STUDENT' } });
    mocks.snapshotCreate.mockResolvedValue({
      id: 'snap-1',
      userId: 'user-a',
      name: 'Comfort Baseline',
      scopeKey: 'classic',
      preset: 'classic',
      objectId: 'plant-ship-roll-whitebox',
      taskId: null,
      odysseyLevelId: null,
      controllerSpec: { kp: 1.6 },
      metricsSummary: { settlingTime: 6.2 },
      notes: 'stable',
      pinned: true,
      createdAt: now,
      updatedAt: now,
    });

    const createRes = await createSnapshot(
      new Request('http://localhost/api/control-workbench/snapshots', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Comfort Baseline',
          scopeKey: 'classic',
          preset: 'classic',
          objectId: 'plant-ship-roll-whitebox',
          controllerSpec: { kp: 1.6 },
          metricsSummary: { settlingTime: 6.2 },
          notes: 'stable',
          pinned: true,
        }),
      }),
    );
    expect(createRes.status).toBe(201);

    mocks.snapshotFindUnique.mockResolvedValue({
      id: 'snap-other',
      userId: 'user-b',
      name: 'Other User Snap',
      scopeKey: 'classic',
      preset: 'classic',
      objectId: null,
      taskId: null,
      odysseyLevelId: null,
      controllerSpec: {},
      metricsSummary: {},
      notes: null,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    });

    const crossPatch = await patchSnapshot(
      new Request('http://localhost/api/control-workbench/snapshots/snap-other', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Hijack' }),
      }),
      { params: Promise.resolve({ snapshotId: 'snap-other' }) },
    );
    expect(crossPatch.status).toBe(403);
    expect(mocks.snapshotUpdate).not.toHaveBeenCalled();

    const crossDelete = await deleteSnapshot(
      new Request('http://localhost/api/control-workbench/snapshots/snap-other', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ snapshotId: 'snap-other' }) },
    );
    expect(crossDelete.status).toBe(403);
    expect(mocks.snapshotDelete).not.toHaveBeenCalled();

    mocks.snapshotFindUnique.mockResolvedValue(null);
    const missingDelete = await deleteSnapshot(
      new Request('http://localhost/api/control-workbench/snapshots/snap-missing', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ snapshotId: 'snap-missing' }) },
    );
    expect(missingDelete.status).toBe(404);
  });
});
