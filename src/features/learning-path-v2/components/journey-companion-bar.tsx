'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Route,
  SkipForward,
} from 'lucide-react';

import type { LearningPathRecordV2 } from '../repository';
import { buildPathExecutionHref } from './node-inspector-panel';

const ACTIVE_PATH_STORAGE_KEY = 'act.pathV2.active';

function JourneyCompanionBarInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlPathId = searchParams.get('pathId');
  const urlNodeId = searchParams.get('pathNodeId') ?? searchParams.get('nodeId');

  const [resolvedPathId, setResolvedPathId] = useState<string | null>(urlPathId);
  const [resolvedNodeId, setResolvedNodeId] = useState<string | null>(urlNodeId);
  const [pathRecord, setPathRecord] = useState<LearningPathRecordV2 | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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

  const loadPath = useCallback(async (id: string, silent = false) => {
    try {
      if (!silent) setRefreshing(true);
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
      if (!silent) setPathRecord(null);
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!resolvedPathId) {
      setPathRecord(null);
      return;
    }
    void loadPath(resolvedPathId);
  }, [loadPath, resolvedPathId]);

  useEffect(() => {
    if (!resolvedPathId) return;
    let debounceTimer: number | null = null;
    const scheduleRefresh = () => {
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void loadPath(resolvedPathId, true);
      }, 250);
    };
    const onRefresh = () => scheduleRefresh();
    const onFocus = () => scheduleRefresh();
    window.addEventListener('act:learning-path-v2:refresh', onRefresh);
    window.addEventListener('focus', onFocus);
    return () => {
      if (debounceTimer) window.clearTimeout(debounceTimer);
      window.removeEventListener('act:learning-path-v2:refresh', onRefresh);
      window.removeEventListener('focus', onFocus);
    };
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

  const applyActionAndUpdate = async (action: 'complete' | 'skip') => {
    try {
      setSubmitting(true);
      setNotice(null);
      const res = await fetch(
        `/api/learning-path-v2/${encodeURIComponent(pathRecord.id)}/nodes/${encodeURIComponent(activeNode.nodeId)}/progress`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action }),
        },
      );
      const json = (await res.json().catch(() => null)) as
        | { path?: LearningPathRecordV2; error?: string }
        | null;
      if (!res.ok || !json?.path) {
        setNotice(json?.error ?? '尚未满足本步达标条件');
        return;
      }
      setPathRecord(json.path);
      if (action === 'skip' && nextPending) {
        const nextHref = buildPathExecutionHref(
          nextPending.href,
          json.path.id,
          nextPending.nodeId,
        );
        try {
          window.sessionStorage.setItem(
            ACTIVE_PATH_STORAGE_KEY,
            JSON.stringify({ pathId: json.path.id, nodeId: nextPending.nodeId }),
          );
        } catch {
          // ignore
        }
        router.push(nextHref);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const returnHref = `/learning-path?pathId=${encodeURIComponent(pathRecord.id)}&nodeId=${encodeURIComponent(activeNode.nodeId)}`;
  const isGuidedSelfCheck = activeNode.completionMode === 'guided_self_check';
  const scopeLabel = activeNode.scopeLabel ?? '当前步骤';
  const ruleText = activeNode.completionRuleText ?? '完成本步要求操作后自动达标';

  return (
    <div
      className="flex flex-col gap-1.5 rounded-lg border border-platform-border bg-platform-surface/95 px-3 py-2 text-xs shadow-sm"
      data-learning-path-companion-bar="true"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href={returnHref}
            className="inline-flex items-center gap-1 rounded-md border border-primary/35 bg-platform-canvas px-2.5 py-1 font-medium text-primary hover:bg-primary/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回学习路径
          </Link>
          <span className="inline-flex items-center gap-1 text-platform-fg-secondary">
            <Route className="h-3.5 w-3.5 text-primary" />
            <span className="max-w-[140px] truncate font-medium text-foreground">
              {pathRecord.title}
            </span>
          </span>
          <span className="rounded bg-platform-canvas-muted px-1.5 py-0.5 text-[11px] text-platform-fg-secondary tabular-nums">
            已完成 {pathRecord.progress.completed}/{pathRecord.progress.total}（{pathRecord.progress.percent}%）
            {pathRecord.progress.skipped > 0 ? ` · 暂跳过 ${pathRecord.progress.skipped}` : ''}
          </span>
          <span className="text-platform-fg-muted">
            · 第 {activeIdx + 1}/{nodes.length} 步：{activeNode.title}
          </span>
          <span className="rounded border border-platform-border px-1.5 py-0.5 text-[10px] text-platform-fg-secondary">
            {scopeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeNode.status === 'completed' ? (
            <>
              <span
                data-testid="companion-step-completed-badge"
                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                本步已达标
              </span>
              {nextPending ? (
                <Link
                  href={buildPathExecutionHref(
                    nextPending.href,
                    pathRecord.id,
                    nextPending.nodeId,
                  )}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1 font-medium text-primary-foreground transition hover:opacity-90"
                >
                  进入下一步：{nextPending.title.slice(0, 14)}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </>
          ) : activeNode.status === 'skipped' ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-md border border-platform-border bg-platform-canvas-muted px-2.5 py-1 text-platform-fg-secondary">
                <SkipForward className="h-3.5 w-3.5" />
                已暂跳过（可随时补做）
              </span>
              {nextPending ? (
                <Link
                  href={buildPathExecutionHref(
                    nextPending.href,
                    pathRecord.id,
                    nextPending.nodeId,
                  )}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-platform-canvas px-2.5 py-1 font-medium text-foreground hover:border-primary"
                >
                  进入下一步：{nextPending.title.slice(0, 14)}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <span
                data-testid="companion-step-pending-badge"
                title={ruleText}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-800 dark:text-amber-200"
              >
                <Clock className="h-3.5 w-3.5" />
                进行中 · 待达标
              </span>
              <span
                className="hidden max-w-[260px] truncate text-[11px] text-platform-fg-muted xl:inline"
                title={ruleText}
              >
                {ruleText}
              </span>
              <button
                type="button"
                title="刷新本步达标核验"
                disabled={refreshing}
                onClick={() => void loadPath(pathRecord.id)}
                className="inline-flex items-center gap-1 rounded-md border border-platform-border px-2 py-1 text-[11px] text-platform-fg-secondary hover:border-primary/40 hover:text-foreground disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                核验
              </button>
              {isGuidedSelfCheck ? (
                <button
                  type="button"
                  disabled={submitting}
                  data-testid="companion-mark-complete-btn"
                  onClick={() => void applyActionAndUpdate('complete')}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/45 bg-platform-canvas px-2.5 py-1 font-medium text-foreground hover:border-primary disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  确认已完成
                </button>
              ) : null}
              <button
                type="button"
                disabled={submitting}
                data-testid="companion-skip-step-btn"
                onClick={() => void applyActionAndUpdate('skip')}
                className="inline-flex items-center gap-1 rounded-md border border-platform-border bg-platform-canvas px-2.5 py-1 text-platform-fg-secondary transition hover:border-primary/40 hover:text-foreground disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SkipForward className="h-3.5 w-3.5" />
                )}
                {nextPending ? '暂先跳过，看下一步' : '暂先跳过'}
              </button>
            </>
          )}
        </div>
      </div>
      {notice ? (
        <p className="text-[11px] text-amber-700 dark:text-amber-300" role="status">
          {notice}
        </p>
      ) : null}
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
