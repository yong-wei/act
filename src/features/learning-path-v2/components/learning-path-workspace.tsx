'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import type { LearningPathRecordV2 } from '../repository';
import type { EntryMode, PathArchetype, SessionLensMinutes, VesselKey } from '../types';
import {
  LaunchpadPanel,
  type LaunchpadCatalog,
  type SignalSummaryView,
} from './launchpad-panel';
import { NodeInspectorPanel } from './node-inspector-panel';
import { ParallelRouteBar } from './parallel-route-bar';
import { RouteControlsBar } from './route-controls-bar';
import { StageMetroRoadmap } from './stage-metro-roadmap';

const ACTIVE_PATH_STORAGE_KEY = 'act.pathV2.active';

interface BootstrapPayload {
  isSandbox: boolean;
  role: string;
  paths: LearningPathRecordV2[];
  catalog: LaunchpadCatalog;
  signalSummary: SignalSummaryView;
}

export function LearningPathWorkspace() {
  const searchParams = useSearchParams();
  const queryPathId = searchParams.get('pathId');
  const queryNodeId = searchParams.get('nodeId');

  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [activePath, setActivePath] = useState<LearningPathRecordV2 | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showLaunchpad, setShowLaunchpad] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestedNarrativeIds = useRef<Set<string>>(new Set());

  const persistActiveContext = useCallback((record: LearningPathRecordV2 | null) => {
    try {
      if (!record) {
        window.sessionStorage.removeItem(ACTIVE_PATH_STORAGE_KEY);
        return;
      }
      window.sessionStorage.setItem(
        ACTIVE_PATH_STORAGE_KEY,
        JSON.stringify({
          pathId: record.id,
          nodeId: record.currentNodeId,
          title: record.title,
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  // Silent background narrative enrichment: zero spinners, zero error UI if LLM fails
  const triggerSilentNarrative = useCallback((record: LearningPathRecordV2) => {
    if (record.narrative || requestedNarrativeIds.current.has(record.id)) return;
    requestedNarrativeIds.current.add(record.id);

    void fetch(`/api/learning-path-v2/${encodeURIComponent(record.id)}/narrative`, {
      method: 'POST',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { status?: string; narrative?: LearningPathRecordV2['narrative'] } | null) => {
        if (data?.status === 'ready' && data.narrative) {
          setActivePath((prev) =>
            prev && prev.id === record.id ? { ...prev, narrative: data.narrative! } : prev,
          );
        }
      })
      .catch(() => {
        // Silent no-op by design
      });
  }, []);

  const loadSinglePath = useCallback(
    async (pathId: string, preferredNodeId?: string | null) => {
      const res = await fetch(`/api/learning-path-v2/${encodeURIComponent(pathId)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { path: LearningPathRecordV2 };
      setActivePath(json.path);
      setBootstrap((prev) =>
        prev
          ? {
              ...prev,
              paths: prev.paths.map((p) => (p.id === json.path.id ? json.path : p)),
            }
          : prev,
      );
      setSelectedNodeId(
        preferredNodeId ??
          json.path.currentNodeId ??
          json.path.payload.nodes[0]?.nodeId ??
          null,
      );
      persistActiveContext(json.path);
      triggerSilentNarrative(json.path);
      return json.path;
    },
    [persistActiveContext, triggerSilentNarrative],
  );

  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/learning-path-v2', { cache: 'no-store' });
      if (!res.ok) throw new Error('学习路径加载失败');
      const data = (await res.json()) as BootstrapPayload;
      setBootstrap(data);

      const preferred =
        (queryPathId && data.paths.find((p) => p.id === queryPathId)) ||
        data.paths.find((p) => p.pathStatus === 'active' || p.pathStatus === 'sandbox') ||
        data.paths[0] ||
        null;

      if (preferred) {
        setShowLaunchpad(false);
        await loadSinglePath(preferred.id, queryNodeId);
      } else {
        setActivePath(null);
        setShowLaunchpad(true);
        persistActiveContext(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [loadSinglePath, persistActiveContext, queryNodeId, queryPathId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleCreatePath = async (input: {
    entryMode: EntryMode;
    vesselKey?: VesselKey;
    volumeId?: string;
    customGoalText?: string;
    archetype?: PathArchetype;
  }) => {
    try {
      setBusy(true);
      setError(null);
      const res = await fetch('/api/learning-path-v2', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error('路线生成失败，请重试');
      const data = (await res.json()) as { path: LearningPathRecordV2 };
      setBootstrap((prev) =>
        prev ? { ...prev, paths: [data.path, ...prev.paths] } : prev,
      );
      setActivePath(data.path);
      setSelectedNodeId(
        data.path.currentNodeId ?? data.path.payload.nodes[0]?.nodeId ?? null,
      );
      setShowLaunchpad(false);
      persistActiveContext(data.path);
      triggerSilentNarrative(data.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : '路线生成失败');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePath = async (id: string) => {
    try {
      setBusy(true);
      const res = await fetch(`/api/learning-path-v2/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) return;
      const remaining = (bootstrap?.paths ?? []).filter((p) => p.id !== id);
      setBootstrap((prev) => (prev ? { ...prev, paths: remaining } : prev));
      if (activePath?.id === id) {
        const next = remaining[0] ?? null;
        setActivePath(next);
        setShowLaunchpad(!next);
        setSelectedNodeId(next?.currentNodeId ?? next?.payload.nodes[0]?.nodeId ?? null);
        persistActiveContext(next);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePatchPath = async (patch: {
    archetype?: PathArchetype;
    sessionMinutes?: SessionLensMinutes;
  }) => {
    if (!activePath) return;
    try {
      setBusy(true);
      const res = await fetch(`/api/learning-path-v2/${encodeURIComponent(activePath.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return;
      const json = (await res.json()) as { path: LearningPathRecordV2 };
      setActivePath(json.path);
      setBootstrap((prev) =>
        prev
          ? { ...prev, paths: prev.paths.map((p) => (p.id === json.path.id ? json.path : p)) }
          : prev,
      );
      setSelectedNodeId(json.path.currentNodeId ?? json.path.payload.nodes[0]?.nodeId ?? null);
      if (patch.archetype) {
        requestedNarrativeIds.current.delete(json.path.id);
        triggerSilentNarrative(json.path);
      }
    } finally {
      setBusy(false);
    }
  };

  const [nodeActionError, setNodeActionError] = useState<string | null>(null);

  const handleNodeAction = async (
    nodeId: string,
    action: 'complete' | 'skip' | 'reopen' | 'quickcheck_wrong' | 'quickcheck_pass',
    reason?: string,
  ) => {
    if (!activePath) return;
    try {
      setBusy(true);
      setNodeActionError(null);
      const res = await fetch(
        `/api/learning-path-v2/${encodeURIComponent(activePath.id)}/nodes/${encodeURIComponent(nodeId)}/progress`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action, reason }),
        },
      );
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        setNodeActionError(errBody?.error ?? '操作失败，请稍后重试');
        return;
      }
      const json = (await res.json()) as {
        path: LearningPathRecordV2;
        addedDetours: Array<{ nodeId: string; title: string }>;
      };
      setActivePath(json.path);
      setBootstrap((prev) =>
        prev
          ? { ...prev, paths: prev.paths.map((p) => (p.id === json.path.id ? json.path : p)) }
          : prev,
      );
      if (json.addedDetours.length > 0) {
        setSelectedNodeId(json.addedDetours[0].nodeId);
      } else if (action === 'complete' || action === 'skip') {
        setSelectedNodeId(json.path.currentNodeId ?? nodeId);
      }
      persistActiveContext(json.path);
    } finally {
      setBusy(false);
    }
  };

  const handleEvolutionAction = async (action: 'adopt' | 'dismiss' | 'extend_next') => {
    if (!activePath) return;
    try {
      setBusy(true);
      const res = await fetch(
        `/api/learning-path-v2/${encodeURIComponent(activePath.id)}/evolution`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action }),
        },
      );
      if (!res.ok) return;
      const json = (await res.json()) as { path: LearningPathRecordV2; extended?: boolean };
      if (json.extended) {
        setBootstrap((prev) =>
          prev ? { ...prev, paths: [json.path, ...prev.paths] } : prev,
        );
      } else {
        setBootstrap((prev) =>
          prev
            ? { ...prev, paths: prev.paths.map((p) => (p.id === json.path.id ? json.path : p)) }
            : prev,
        );
      }
      setActivePath(json.path);
      setSelectedNodeId(json.path.currentNodeId ?? json.path.payload.nodes[0]?.nodeId ?? null);
      persistActiveContext(json.path);
      triggerSilentNarrative(json.path);
    } finally {
      setBusy(false);
    }
  };

  if (loading && !bootstrap) {
    return (
      <div className="space-y-4 py-6">
        <div className="h-14 animate-pulse rounded-xl bg-platform-surface" />
        <div className="h-64 animate-pulse rounded-xl bg-platform-surface" />
      </div>
    );
  }

  if (error && !bootstrap) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-foreground">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => void loadWorkspace()}
          className="mt-3 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground"
        >
          重新加载
        </button>
      </div>
    );
  }

  if (!bootstrap) return null;

  const selectedNode =
    activePath?.payload.nodes.find((n) => n.nodeId === selectedNodeId) ??
    activePath?.payload.nodes.find((n) => n.nodeId === activePath.currentNodeId) ??
    activePath?.payload.nodes[0] ??
    null;

  return (
    <div className="space-y-5" data-learning-path-v2-workspace="true">
      <ParallelRouteBar
        paths={bootstrap.paths}
        activePathId={activePath?.id ?? null}
        showLaunchpad={showLaunchpad}
        onSelectPath={(id) => {
          setShowLaunchpad(false);
          void loadSinglePath(id);
        }}
        onToggleLaunchpad={() => {
          if (showLaunchpad && activePath) {
            setShowLaunchpad(false);
          } else {
            setShowLaunchpad(true);
          }
        }}
        onDeletePath={(id) => void handleDeletePath(id)}
      />

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          {error}
        </div>
      ) : null}

      {showLaunchpad || !activePath ? (
        <LaunchpadPanel
          catalog={bootstrap.catalog}
          signalSummary={bootstrap.signalSummary}
          isSandbox={bootstrap.isSandbox}
          creating={busy}
          onCreatePath={(input) => void handleCreatePath(input)}
        />
      ) : (
        <div className="space-y-5">
          {bootstrap.isSandbox ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              个人体验沙盒模式：此路线仅用于教师/管理员体验流程，不写入任何学生记录。
            </div>
          ) : null}

          <RouteControlsBar
            pathRecord={activePath}
            updating={busy}
            onSwitchArchetype={(archetype) => void handlePatchPath({ archetype })}
            onSwitchSessionMinutes={(sessionMinutes) =>
              void handlePatchPath({ sessionMinutes })
            }
            onEvolutionAction={(action) => void handleEvolutionAction(action)}
          />

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)] lg:items-start">
            <StageMetroRoadmap
              payload={activePath.payload}
              narrative={activePath.narrative}
              currentNodeId={activePath.currentNodeId}
              selectedNodeId={selectedNode?.nodeId ?? null}
              onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
              onSkipDetour={(nodeId) => void handleNodeAction(nodeId, 'skip')}
            />
            <NodeInspectorPanel
              pathId={activePath.id}
              node={selectedNode}
              narrative={activePath.narrative}
              busy={busy}
              actionError={nodeActionError}
              onCompleteNode={(nodeId) => void handleNodeAction(nodeId, 'complete')}
              onSkipDetour={(nodeId) => void handleNodeAction(nodeId, 'skip')}
              onReopenNode={(nodeId) => void handleNodeAction(nodeId, 'reopen')}
              onSubmitQuickCheck={(nodeId, correct, reason) =>
                void handleNodeAction(
                  nodeId,
                  correct ? 'quickcheck_pass' : 'quickcheck_wrong',
                  reason,
                )
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
