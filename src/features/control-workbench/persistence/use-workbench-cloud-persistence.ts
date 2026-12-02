'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { WorkbenchPresetId } from '../contracts';
import type {
  ControlWorkbenchSnapshotRecord,
  ControlWorkbenchStateRecord,
} from './cloud-store';

export type WorkbenchCloudPreset = 'classic' | 'composite' | 'predictive' | 'blackbox' | 'odyssey';
export type WorkbenchCloudSyncMode = 'syncing' | 'cloud' | 'local-only' | 'error';

export interface SaveWorkbenchStatePatch {
  layoutConfig?: Record<string, unknown>;
  controllerDraft?: Record<string, unknown>;
  scenarioConfig?: Record<string, unknown>;
  lastRunSummary?: Record<string, unknown> | null;
}

export interface CreateWorkbenchSnapshotInput {
  name: string;
  controllerSpec: Record<string, unknown>;
  metricsSummary: Record<string, unknown>;
  notes?: string | null;
  pinned?: boolean;
}

export interface UseWorkbenchCloudPersistenceOptions {
  scopeKey: string;
  preset: WorkbenchPresetId | WorkbenchCloudPreset;
  objectId?: string | null;
  taskId?: string | null;
  odysseyLevelId?: string | null;
  cloudEnabled?: boolean;
}

export function mapWorkbenchPresetToCloudPreset(
  preset: WorkbenchPresetId | WorkbenchCloudPreset,
): WorkbenchCloudPreset {
  if (preset === 'classic-whitebox' || preset === 'free-explore' || preset === 'classic') {
    return 'classic';
  }
  if (preset === 'composite-control' || preset === 'composite') {
    return 'composite';
  }
  if (preset === 'predictive-control' || preset === 'predictive') {
    return 'predictive';
  }
  if (preset === 'blackbox-identification' || preset === 'blackbox') {
    return 'blackbox';
  }
  return 'odyssey';
}

function getLocalFallbackKey(scopeKey: string) {
  return `cw-local-cloud-fallback:${scopeKey}`;
}

function readLocalSnapshots(scopeKey: string): ControlWorkbenchSnapshotRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(getLocalFallbackKey(scopeKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ControlWorkbenchSnapshotRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSnapshots(scopeKey: string, snapshots: ControlWorkbenchSnapshotRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(getLocalFallbackKey(scopeKey), JSON.stringify(snapshots));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function formatCloudSyncStatusLabel(syncMode: WorkbenchCloudSyncMode): string {
  if (syncMode === 'cloud') return '云端已同步';
  if (syncMode === 'syncing') return '同步中…';
  if (syncMode === 'local-only') return '仅本地会话保存（登录后可跨设备同步）';
  return '云端同步异常（已保留本地更改）';
}

export function useWorkbenchCloudPersistence({
  scopeKey,
  preset,
  objectId = null,
  taskId = null,
  odysseyLevelId = null,
  cloudEnabled = true,
}: UseWorkbenchCloudPersistenceOptions) {
  const cloudPreset = useMemo(() => mapWorkbenchPresetToCloudPreset(preset), [preset]);
  const [syncMode, setSyncMode] = useState<WorkbenchCloudSyncMode>(cloudEnabled ? 'syncing' : 'local-only');
  const [cloudState, setCloudState] = useState<ControlWorkbenchStateRecord | null>(null);
  const [snapshots, setSnapshots] = useState<ControlWorkbenchSnapshotRecord[]>([]);
  const [selectedCompareSnapshotId, setSelectedCompareSnapshotId] = useState<string | null>(null);

  const scopeRef = useRef(scopeKey);
  scopeRef.current = scopeKey;
  const loadedScopeRef = useRef<string | null>(null);
  const syncModeRef = useRef<WorkbenchCloudSyncMode>(syncMode);
  syncModeRef.current = syncMode;
  const cloudStateRef = useRef<ControlWorkbenchStateRecord | null>(cloudState);
  cloudStateRef.current = cloudState;
  const latestPayloadRef = useRef<SaveWorkbenchStatePatch>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    latestPayloadRef.current = {};
    if (!cloudEnabled) {
      loadedScopeRef.current = scopeKey;
      syncModeRef.current = 'local-only';
      cloudStateRef.current = null;
      setSyncMode('local-only');
      setCloudState(null);
      setSelectedCompareSnapshotId(null);
      setSnapshots(readLocalSnapshots(scopeKey));
      return;
    }

    loadedScopeRef.current = null;
    syncModeRef.current = 'syncing';
    cloudStateRef.current = null;
    setSyncMode('syncing');
    setCloudState(null);
    setSelectedCompareSnapshotId(null);

    const load = async () => {
      try {
        const params = new URLSearchParams({ scopeKey });
        const [stateResp, snapResp] = await Promise.all([
          fetch(`/api/control-workbench/state?${params.toString()}`, { cache: 'no-store' }),
          fetch(`/api/control-workbench/snapshots?${params.toString()}`, { cache: 'no-store' }),
        ]);

        if (cancelled || scopeRef.current !== scopeKey) return;

        if (stateResp.status === 401 || snapResp.status === 401) {
          loadedScopeRef.current = scopeKey;
          syncModeRef.current = 'local-only';
          setSyncMode('local-only');
          setSnapshots(readLocalSnapshots(scopeKey));
          return;
        }

        if (!stateResp.ok || !snapResp.ok) {
          loadedScopeRef.current = scopeKey;
          syncModeRef.current = 'error';
          setSyncMode('error');
          setSnapshots(readLocalSnapshots(scopeKey));
          return;
        }

        const stateJson = (await stateResp.json()) as { state?: ControlWorkbenchStateRecord | null };
        const snapJson = (await snapResp.json()) as { snapshots?: ControlWorkbenchSnapshotRecord[] };
        if (cancelled || scopeRef.current !== scopeKey) return;

        const nextState = stateJson.state ?? null;
        loadedScopeRef.current = scopeKey;
        syncModeRef.current = 'cloud';
        cloudStateRef.current = nextState;
        setCloudState(nextState);
        const loadedSnapshots = Array.isArray(snapJson.snapshots) ? snapJson.snapshots : [];
        setSnapshots(loadedSnapshots);
        writeLocalSnapshots(scopeKey, loadedSnapshots);
        setSyncMode('cloud');
      } catch {
        if (!cancelled && scopeRef.current === scopeKey) {
          loadedScopeRef.current = scopeKey;
          syncModeRef.current = 'error';
          setSyncMode('error');
          setSnapshots(readLocalSnapshots(scopeKey));
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [cloudEnabled, scopeKey]);

  const flushStateSave = useCallback(
    async (targetScopeKey: string, patch: SaveWorkbenchStatePatch) => {
      if (
        scopeRef.current !== targetScopeKey
        || loadedScopeRef.current !== targetScopeKey
        || syncModeRef.current !== 'cloud'
      ) {
        return;
      }
      const prevCloudState =
        cloudStateRef.current?.scopeKey === targetScopeKey ? cloudStateRef.current : null;
      try {
        const resp = await fetch('/api/control-workbench/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scopeKey: targetScopeKey,
            preset: cloudPreset,
            objectId,
            taskId,
            odysseyLevelId,
            layoutConfig: patch.layoutConfig ?? prevCloudState?.layoutConfig ?? {},
            controllerDraft: patch.controllerDraft ?? prevCloudState?.controllerDraft ?? {},
            scenarioConfig: patch.scenarioConfig ?? prevCloudState?.scenarioConfig ?? {},
            lastRunSummary:
              patch.lastRunSummary !== undefined
                ? patch.lastRunSummary
                : (prevCloudState?.lastRunSummary ?? null),
          }),
        });
        if (scopeRef.current !== targetScopeKey) return;
        if (resp.status === 401) {
          syncModeRef.current = 'local-only';
          setSyncMode('local-only');
          return;
        }
        if (!resp.ok) {
          syncModeRef.current = 'error';
          setSyncMode('error');
          return;
        }
        const json = (await resp.json()) as { state?: ControlWorkbenchStateRecord };
        if (json.state && scopeRef.current === targetScopeKey) {
          cloudStateRef.current = json.state;
          syncModeRef.current = 'cloud';
          setCloudState(json.state);
          setSyncMode('cloud');
        }
      } catch {
        if (scopeRef.current === targetScopeKey) {
          syncModeRef.current = 'error';
          setSyncMode('error');
        }
      }
    },
    [cloudPreset, objectId, odysseyLevelId, taskId],
  );

  const saveState = useCallback(
    (patch: SaveWorkbenchStatePatch) => {
      if (loadedScopeRef.current !== scopeKey || syncModeRef.current !== 'cloud') {
        return;
      }
      latestPayloadRef.current = {
        ...latestPayloadRef.current,
        ...patch,
      };
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      const targetScope = scopeKey;
      const targetPatch = latestPayloadRef.current;
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void flushStateSave(targetScope, targetPatch);
      }, 600);
    },
    [flushStateSave, scopeKey],
  );

  const createSnapshot = useCallback(
    async (input: CreateWorkbenchSnapshotInput): Promise<ControlWorkbenchSnapshotRecord | null> => {
      const cleanName = input.name.trim();
      if (!cleanName) return null;

      if (syncMode === 'local-only') {
        const now = new Date().toISOString();
        const localRecord: ControlWorkbenchSnapshotRecord = {
          id: `local-snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          userId: 'local-guest',
          name: cleanName,
          scopeKey,
          preset: cloudPreset,
          objectId,
          taskId,
          odysseyLevelId,
          controllerSpec: input.controllerSpec,
          metricsSummary: input.metricsSummary,
          notes: input.notes ?? null,
          pinned: Boolean(input.pinned),
          createdAt: now,
          updatedAt: now,
        };
        setSnapshots((current) => {
          const next = [localRecord, ...current];
          writeLocalSnapshots(scopeKey, next);
          return next;
        });
        return localRecord;
      }

      try {
        const resp = await fetch('/api/control-workbench/snapshots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            scopeKey,
            preset: cloudPreset,
            objectId,
            taskId,
            odysseyLevelId,
            controllerSpec: input.controllerSpec,
            metricsSummary: input.metricsSummary,
            notes: input.notes ?? null,
            pinned: Boolean(input.pinned),
          }),
        });

        if (resp.status === 401) {
          setSyncMode('local-only');
          const now = new Date().toISOString();
          const localRecord: ControlWorkbenchSnapshotRecord = {
            id: `local-snap-${Date.now().toString(36)}`,
            userId: 'local-guest',
            name: cleanName,
            scopeKey,
            preset: cloudPreset,
            objectId,
            taskId,
            odysseyLevelId,
            controllerSpec: input.controllerSpec,
            metricsSummary: input.metricsSummary,
            notes: input.notes ?? null,
            pinned: Boolean(input.pinned),
            createdAt: now,
            updatedAt: now,
          };
          setSnapshots((current) => {
            const next = [localRecord, ...current];
            writeLocalSnapshots(scopeKey, next);
            return next;
          });
          return localRecord;
        }

        if (!resp.ok) {
          setSyncMode('error');
          return null;
        }
        const json = (await resp.json()) as { snapshot?: ControlWorkbenchSnapshotRecord };
        if (json.snapshot) {
          const created = json.snapshot;
          setSnapshots((current) => {
            const next = [created, ...current.filter((item) => item.id !== created.id)];
            writeLocalSnapshots(scopeKey, next);
            return next;
          });
          setSyncMode('cloud');
          return created;
        }
        return null;
      } catch {
        setSyncMode('error');
        return null;
      }
    },
    [cloudPreset, objectId, odysseyLevelId, scopeKey, syncMode, taskId],
  );

  const togglePinSnapshot = useCallback(
    async (snapshotId: string, pinned: boolean) => {
      if (syncMode === 'local-only' || snapshotId.startsWith('local-snap-')) {
        setSnapshots((current) => {
          const next = current.map((item) =>
            item.id === snapshotId
              ? { ...item, pinned, updatedAt: new Date().toISOString() }
              : item,
          );
          writeLocalSnapshots(scopeKey, next);
          return next;
        });
        return;
      }

      try {
        const resp = await fetch(`/api/control-workbench/snapshots/${encodeURIComponent(snapshotId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pinned }),
        });
        if (!resp.ok) return;
        const json = (await resp.json()) as { snapshot?: ControlWorkbenchSnapshotRecord };
        if (json.snapshot) {
          const updated = json.snapshot;
          setSnapshots((current) => {
            const next = current.map((item) => (item.id === snapshotId ? updated : item));
            writeLocalSnapshots(scopeKey, next);
            return next;
          });
        }
      } catch {
        setSyncMode('error');
      }
    },
    [scopeKey, syncMode],
  );

  const deleteSnapshot = useCallback(
    async (snapshotId: string) => {
      if (syncMode === 'local-only' || snapshotId.startsWith('local-snap-')) {
        setSnapshots((current) => {
          const next = current.filter((item) => item.id !== snapshotId);
          writeLocalSnapshots(scopeKey, next);
          return next;
        });
        setSelectedCompareSnapshotId((current) => (current === snapshotId ? null : current));
        return;
      }

      try {
        const resp = await fetch(`/api/control-workbench/snapshots/${encodeURIComponent(snapshotId)}`, {
          method: 'DELETE',
        });
        if (!resp.ok) return;
        setSnapshots((current) => {
          const next = current.filter((item) => item.id !== snapshotId);
          writeLocalSnapshots(scopeKey, next);
          return next;
        });
        setSelectedCompareSnapshotId((current) => (current === snapshotId ? null : current));
      } catch {
        setSyncMode('error');
      }
    },
    [scopeKey, syncMode],
  );

  const selectedCompareSnapshot = useMemo(
    () => snapshots.find((item) => item.id === selectedCompareSnapshotId) ?? null,
    [selectedCompareSnapshotId, snapshots],
  );

  return {
    syncMode,
    syncStatusLabel: formatCloudSyncStatusLabel(syncMode),
    cloudState,
    snapshots,
    selectedCompareSnapshotId,
    selectedCompareSnapshot,
    setSelectedCompareSnapshotId,
    saveState,
    createSnapshot,
    togglePinSnapshot,
    deleteSnapshot,
  };
}
