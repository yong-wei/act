'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Route } from 'lucide-react';

import type { LearningPathRecordV2 } from '../repository';
import { buildPathExecutionHref } from './node-inspector-panel';

const ACTIVE_PATH_STORAGE_KEY = 'act.pathV2.active';

function JourneyCompanionBarInner() {
  const searchParams = useSearchParams();
  const urlPathId = searchParams.get('pathId');
  const urlNodeId = searchParams.get('pathNodeId') ?? searchParams.get('nodeId');

  const [resolvedPathId, setResolvedPathId] = useState<string | null>(urlPathId);
  const [resolvedNodeId, setResolvedNodeId] = useState<string | null>(urlNodeId);
  const [pathRecord, setPathRecord] = useState<LearningPathRecordV2 | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (urlPathId) {
      setResolvedPathId(urlPathId);
      setResolvedNodeId(urlNodeId);
      try {
        window.sessionStorage.setItem(
          ACTIVE_PATH_STORAGE_KEY,
          JSON.stringify({ pathId: urlPathId, nodeId: urlNodeId }),
        );
      } catch {
        // ignore storage restrictions
      }
      return;
    }

    try {
      const saved = window.sessionStorage.getItem(ACTIVE_PATH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { pathId?: string; nodeId?: string };
        if (parsed.pathId) {
          setResolvedPathId(parsed.pathId);
          setResolvedNodeId(urlNodeId ?? parsed.nodeId ?? null);
        }
      }
    } catch {
      // ignore invalid cache
    }
  }, [urlNodeId, urlPathId]);

  const loadPath = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/learning-path-v2/${encodeURIComponent(id)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        setPathRecord(null);
        return;
      }
      const data = (await res.json()) as { path: LearningPathRecordV2 };
      setPathRecord(data.path);
    } catch {
      setPathRecord(null);
    }
  }, []);

  useEffect(() => {
    if (!resolvedPathId) {
      setPathRecord(null);
      return;
    }
    void loadPath(resolvedPathId);
  }, [loadPath, resolvedPathId]);

  if (!pathRecord) return null;

  const nodes = pathRecord.payload.nodes;
  const activeNode =
    nodes.find((n) => n.nodeId === resolvedNodeId) ??
    nodes.find((n) => n.nodeId === pathRecord.currentNodeId) ??
    nodes[0];

  if (!activeNode) return null;

  const activeIdx = nodes.findIndex((n) => n.nodeId === activeNode.nodeId);
  const nextPending = nodes.find(
    (n, idx) => idx > activeIdx && n.status !== 'completed' && n.status !== 'skipped',
  );

  const handleCompleteAndContinue = async () => {
    try {
      setSubmitting(true);
      const res = await fetch(
        `/api/learning-path-v2/${encodeURIComponent(pathRecord.id)}/nodes/${encodeURIComponent(activeNode.nodeId)}/progress`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'complete' }),
        },
      );
      if (!res.ok) return;
      const json = (await res.json()) as { path: LearningPathRecordV2 };
      setPathRecord(json.path);
      const nextId = json.path.currentNodeId;
      setResolvedNodeId(nextId);
      try {
        window.sessionStorage.setItem(
          ACTIVE_PATH_STORAGE_KEY,
          JSON.stringify({ pathId: json.path.id, nodeId: nextId }),
        );
      } catch {
        // ignore
      }
    } finally {
      setSubmitting(false);
    }
  };

  const returnHref = `/learning-path?pathId=${encodeURIComponent(pathRecord.id)}&nodeId=${encodeURIComponent(activeNode.nodeId)}`;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 text-xs"
      data-learning-path-companion-bar="true"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Link
          href={returnHref}
          className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-platform-surface px-2.5 py-1 font-medium text-primary hover:bg-primary/15"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回学习路径
        </Link>
        <span className="inline-flex items-center gap-1 text-platform-fg-secondary">
          <Route className="h-3.5 w-3.5 text-primary" />
          <span className="max-w-[160px] truncate font-medium text-foreground">
            {pathRecord.title}
          </span>
        </span>
        <span className="text-platform-fg-muted">
          · 第 {activeIdx + 1}/{nodes.length} 步：{activeNode.title}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {activeNode.status !== 'completed' ? (
          <button
            type="button"
            disabled={submitting}
            data-testid="companion-mark-complete-btn"
            onClick={() => void handleCompleteAndContinue()}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 font-medium text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            完成当前步骤
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-1 text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            本步已记录完成
          </span>
        )}
        {nextPending ? (
          <Link
            href={buildPathExecutionHref(nextPending.href, pathRecord.id, nextPending.nodeId)}
            className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-platform-surface px-2.5 py-1 font-medium text-foreground hover:border-primary"
          >
            下一步：{nextPending.title.slice(0, 14)}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function JourneyCompanionBar() {
  return (
    <Suspense fallback={null}>
      <JourneyCompanionBarInner />
    </Suspense>
  );
}
