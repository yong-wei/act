'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  HelpCircle,
  RotateCcw,
  SkipForward,
} from 'lucide-react';

import type { LlmPathNarrative, PathNodeV2 } from '../types';
import { describeNodeCompletionSpec } from '../completion-rules';
import { cn } from '@/lib/utils';

interface NodeInspectorPanelProps {
  pathId: string;
  node: PathNodeV2 | null;
  narrative: LlmPathNarrative | null;
  busy: boolean;
  actionError?: string | null;
  onCompleteNode: (nodeId: string) => void;
  onSkipDetour: (nodeId: string) => void;
  onReopenNode?: (nodeId: string) => void;
  onSubmitQuickCheck: (nodeId: string, correct: boolean, reason?: string) => void;
}

export function buildPathExecutionHref(
  rawHref: string,
  pathId: string,
  nodeId: string,
): string {
  const [beforeHash, hashPart] = rawHref.split('#');
  const separator = beforeHash.includes('?') ? '&' : '?';
  const query = `pathId=${encodeURIComponent(pathId)}&pathNodeId=${encodeURIComponent(nodeId)}`;
  return `${beforeHash}${separator}${query}${hashPart ? `#${hashPart}` : ''}`;
}

export function NodeInspectorPanel({
  pathId,
  node,
  narrative,
  busy,
  actionError,
  onCompleteNode,
  onSkipDetour,
  onReopenNode,
  onSubmitQuickCheck,
}: NodeInspectorPanelProps) {
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>({});
  const [checkedResults, setCheckedResults] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!node) {
    return (
      <aside className="rounded-xl border border-platform-border bg-platform-surface p-5 text-xs text-platform-fg-secondary">
        请从左侧路线图中选择任意节点查看任务要点、自测检验与随身参考资料。
      </aside>
    );
  }

  const targetHref = buildPathExecutionHref(node.href, pathId, node.nodeId);
  const llmHint = narrative?.nodeHints?.[node.nodeId];
  const fallbackSpec = describeNodeCompletionSpec(node);
  const scopeLabel = node.scopeLabel ?? fallbackSpec.scopeLabel;
  const completionMode = node.completionMode ?? fallbackSpec.completionMode;
  const completionRuleText = node.completionRuleText ?? fallbackSpec.completionRuleText;

  return (
    <aside
      className="space-y-4 rounded-xl border border-platform-border bg-platform-surface p-5 lg:sticky lg:top-4"
      data-learning-path-inspector="true"
    >
      <div className="space-y-1.5 border-b border-platform-border/60 pb-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-primary">
          <div className="flex items-center gap-1.5">
            <span>{node.stageTitle}</span>
            <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px]">
              {scopeLabel}
            </span>
          </div>
          <span>预计 {node.estimatedMinutes} 分钟</span>
        </div>
        <h2 className="text-base font-semibold text-foreground">{node.title}</h2>
        {node.subtitle ? (
          <p className="text-xs leading-5 text-platform-fg-secondary">{node.subtitle}</p>
        ) : null}
        {llmHint ? (
          <p className="rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary transition-opacity duration-500">
            {llmHint}
          </p>
        ) : null}
      </div>

      {/* 达标条件提示 */}
      <div
        className={cn(
          'rounded-lg border px-3 py-2.5 text-xs leading-5',
          node.status === 'completed'
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-platform-border bg-platform-canvas-muted text-platform-fg-secondary',
        )}
      >
        {node.status === 'completed' ? (
          <div className="flex items-start gap-1.5">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{node.completionEvidenceSummary ?? '已达到本步要求并记为完成'}</span>
          </div>
        ) : (
          <div className="flex items-start gap-1.5">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              <strong className="text-foreground">本步达标条件：</strong>
              {completionRuleText}
            </span>
          </div>
        )}
      </div>

      {node.interactionHint || node.evidenceHint ? (
        <div className="space-y-2 rounded-lg border border-platform-border/70 bg-platform-canvas-muted p-3 text-xs">
          {node.interactionHint ? (
            <div>
              <span className="font-medium text-foreground">操作要点：</span>
              <span className="text-platform-fg-secondary">{node.interactionHint}</span>
            </div>
          ) : null}
          {node.evidenceHint ? (
            <div>
              <span className="font-medium text-foreground">过关判据：</span>
              <span className="text-platform-fg-secondary">{node.evidenceHint}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 执行与标记操作 */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={targetHref}
          data-testid="launch-node-target-link"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90"
        >
          进入学习 / 实验（达标后自动点亮）
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        {node.status !== 'completed' && completionMode === 'guided_self_check' ? (
          <button
            type="button"
            disabled={busy}
            data-testid="mark-node-complete-btn"
            onClick={() => onCompleteNode(node.nodeId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-platform-canvas px-3 py-2 text-xs font-medium text-foreground hover:border-primary disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            确认已完成
          </button>
        ) : null}
        {node.status !== 'completed' && node.status !== 'skipped' ? (
          <button
            type="button"
            disabled={busy}
            data-testid="skip-node-btn"
            onClick={() => onSkipDetour(node.nodeId)}
            className="inline-flex items-center gap-1 rounded-lg border border-platform-border px-3 py-2 text-xs text-platform-fg-secondary hover:border-amber-400"
          >
            <SkipForward className="h-3.5 w-3.5" />
            暂先跳过（不计入完成度）
          </button>
        ) : null}
        {node.status === 'skipped' && onReopenNode ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onReopenNode(node.nodeId)}
            className="inline-flex items-center gap-1 rounded-lg border border-platform-border px-3 py-2 text-xs text-platform-fg-secondary hover:border-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复待学
          </button>
        ) : null}
      </div>

      {actionError ? (
        <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
          {actionError}
        </p>
      ) : null}

      {/* 页内 QuickCheck 微检验（错题触发可跳过补救微支路） */}
      {node.quickChecks && node.quickChecks.length > 0 ? (
        <div
          className="space-y-3 rounded-lg border border-platform-border bg-platform-canvas-muted p-3.5"
          data-testid="inline-quickcheck-box"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
            随堂微自测（错答将为你挂接可跳过补救提示）
          </div>
          {node.quickChecks.slice(0, 1).map((qc) => {
            const chosen = selectedChoices[qc.id];
            const verdict = checkedResults[qc.id];
            return (
              <div key={qc.id} className="space-y-2 text-xs">
                <p className="leading-5 text-foreground">{qc.prompt}</p>
                <div className="space-y-1.5">
                  {qc.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSelectedChoices((prev) => ({ ...prev, [qc.id]: opt.id }))
                      }
                      className={cn(
                        'flex w-full items-start gap-2 rounded border px-2.5 py-2 text-left transition',
                        chosen === opt.id
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-platform-border/70 bg-platform-surface text-platform-fg-secondary hover:border-primary/40',
                      )}
                    >
                      <span className="font-semibold text-primary">{opt.label}.</span>
                      <span>{opt.text}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!chosen || busy}
                  data-testid="inline-quickcheck-submit"
                  onClick={() => {
                    if (!chosen) return;
                    const isCorrect = chosen === qc.correctOptionId;
                    setCheckedResults((prev) => ({ ...prev, [qc.id]: isCorrect }));
                    onSubmitQuickCheck(
                      node.nodeId,
                      isCorrect,
                      isCorrect ? undefined : `在「${node.title}」微自测中存在概念偏差`,
                    );
                  }}
                  className="rounded-md bg-primary/15 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/25 disabled:opacity-50"
                >
                  提交检验
                </button>
                {typeof verdict === 'boolean' ? (
                  <div
                    className={cn(
                      'rounded p-2 text-[11px] leading-5',
                      verdict
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : 'bg-amber-500/10 text-amber-200',
                    )}
                  >
                    {verdict ? '回答正确！已巩固本节要点。' : '思路有偏差，已在当前节点后补充了一条可随时跳过的微补救支路。'}
                    {qc.explanation ? <p className="mt-1 opacity-90">{qc.explanation}</p> : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 随身参考抽屉（知识卡 / 信息图 / 教材节按需查阅，不稀释主路径） */}
      <div className="rounded-lg border border-platform-border/80 bg-platform-canvas-muted">
        <button
          type="button"
          data-testid="toggle-reference-aids-drawer"
          onClick={() => setDrawerOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium text-platform-fg-secondary hover:text-foreground"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookMarked className="h-3.5 w-3.5 text-primary" />
            随身参考抽屉（概念卡 · 信息图 · 教材拓展 {node.referenceAids.length} 项）
          </span>
          {drawerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {drawerOpen ? (
          <div className="space-y-1.5 border-t border-platform-border/60 p-3">
            {node.referenceAids.length === 0 ? (
              <p className="text-[11px] text-platform-fg-muted">
                当前节点暂未附带额外百科资料，可直接查看互动讲义正文。
              </p>
            ) : (
              node.referenceAids.map((aid) => (
                <Link
                  key={aid.id}
                  href={aid.href}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center justify-between rounded border border-platform-border/60 bg-platform-surface px-2.5 py-2 text-xs text-platform-fg-secondary hover:border-primary/40 hover:text-foreground"
                >
                  <span className="truncate">{aid.title}</span>
                  <span className="ml-2 shrink-0 text-[10px] text-primary">
                    {aid.kind === 'knowledge_card'
                      ? '概念卡'
                      : aid.kind === 'infographic'
                        ? '信息图'
                        : '教材节'}
                  </span>
                </Link>
              ))
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
