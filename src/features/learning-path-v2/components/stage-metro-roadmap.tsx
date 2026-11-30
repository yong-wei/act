'use client';

import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FlaskConical,
  HelpCircle,
  Ship,
  SkipForward,
  Sparkles,
} from 'lucide-react';

import type {
  LearningPathPayloadV2,
  LlmPathNarrative,
  PathNodeV2,
} from '../types';
import { cn } from '@/lib/utils';

interface StageMetroRoadmapProps {
  payload: LearningPathPayloadV2;
  narrative: LlmPathNarrative | null;
  currentNodeId: string | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onSkipDetour: (nodeId: string) => void;
}

type RenderEntry =
  | { type: 'single'; node: PathNodeV2 }
  | { type: 'group'; groupId: string; groupTitle: string; nodes: PathNodeV2[] };

function groupStageNodes(nodes: PathNodeV2[]): RenderEntry[] {
  const entries: RenderEntry[] = [];
  for (const node of nodes) {
    if (node.groupId && node.kind === 'simulation_step') {
      const prev = entries[entries.length - 1];
      if (prev && prev.type === 'group' && prev.groupId === node.groupId) {
        prev.nodes.push(node);
        continue;
      }
      entries.push({
        type: 'group',
        groupId: node.groupId,
        groupTitle: node.groupTitle ?? '实船原子实验步骤组',
        nodes: [node],
      });
    } else {
      entries.push({ type: 'single', node });
    }
  }
  return entries;
}

function NodeKindIcon({ node }: { node: PathNodeV2 }) {
  if (node.status === 'completed') {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />;
  }
  if (node.status === 'skipped') {
    return <SkipForward className="h-4 w-4 shrink-0 text-platform-fg-muted" />;
  }
  if (node.kind === 'simulation_step') {
    return <Ship className="h-4 w-4 shrink-0 text-sky-400" />;
  }
  if (node.kind === 'adaptive_quiz') {
    return <HelpCircle className="h-4 w-4 shrink-0 text-amber-400" />;
  }
  if (node.hasLab || node.kind === 'interactive_tool') {
    return <FlaskConical className="h-4 w-4 shrink-0 text-violet-400" />;
  }
  if (node.kind === 'interactive_course') {
    return <Sparkles className="h-4 w-4 shrink-0 text-primary" />;
  }
  return <BookOpen className="h-4 w-4 shrink-0 text-primary" />;
}

export function StageMetroRoadmap({
  payload,
  narrative,
  currentNodeId,
  selectedNodeId,
  onSelectNode,
  onSkipDetour,
}: StageMetroRoadmapProps) {
  const nodeMap = new Map(payload.nodes.map((n) => [n.nodeId, n]));
  const sessionSet = new Set(payload.sessionWindowNodeIds);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <div className="space-y-4" data-learning-path-roadmap="true">
      {payload.stages.map((stage) => {
        const stageNodes = stage.nodeIds
          .map((id) => nodeMap.get(id))
          .filter((n): n is PathNodeV2 => Boolean(n));
        const completedInStage = stageNodes.filter((n) => n.status === 'completed').length;
        const skippedInStage = stageNodes.filter((n) => n.status === 'skipped').length;
        const groupedEntries = groupStageNodes(stageNodes);
        const stageIntro = narrative?.stageIntros?.[stage.stageId];

        return (
          <section
            key={stage.stageId}
            className="rounded-xl border border-platform-border bg-platform-surface p-4"
          >
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-platform-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                    {stage.order}
                  </span>
                  <h2 className="text-sm font-semibold text-foreground">{stage.title}</h2>
                </div>
                <p className="mt-1 text-xs text-platform-fg-secondary">{stage.subtitle}</p>
                {stageIntro ? (
                  <p className="mt-1 text-xs text-primary/90 transition-opacity duration-500">
                    {stageIntro}
                  </p>
                ) : null}
              </div>
              <span className="rounded-full border border-platform-border bg-platform-canvas-muted px-2.5 py-0.5 text-[11px] text-platform-fg-secondary tabular-nums">
                {completedInStage}/{stageNodes.length} 步
                {skippedInStage > 0 ? ` · 跳过 ${skippedInStage}` : ''}
              </span>
            </header>

            <div className="mt-3 space-y-2">
              {groupedEntries.map((entry) => {
                if (entry.type === 'single') {
                  const node = entry.node;
                  const isSelected = node.nodeId === selectedNodeId;
                  const isCurrent = node.nodeId === currentNodeId;
                  const inSession = sessionSet.has(node.nodeId);
                  return (
                    <div
                      key={node.nodeId}
                      data-testid={`path-node-${node.nodeId}`}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition',
                        node.isDetour ? 'ml-5 border-dashed border-amber-500/50 bg-amber-500/5' : '',
                        isSelected
                          ? 'border-primary bg-primary/10'
                          : inSession
                            ? 'border-primary/40 bg-platform-canvas-muted'
                            : 'border-platform-border/70 bg-platform-canvas-muted/60 hover:border-primary/40',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectNode(node.nodeId)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <NodeKindIcon node={node} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                'truncate text-xs font-medium',
                                node.status === 'skipped'
                                  ? 'line-through text-platform-fg-muted'
                                  : 'text-foreground',
                              )}
                            >
                              {node.title}
                            </span>
                            {node.scopeLabel ? (
                              <span className="rounded border border-platform-border px-1.5 py-0.5 text-[10px] text-platform-fg-muted">
                                {node.scopeLabel}
                              </span>
                            ) : null}
                            {node.status === 'skipped' ? (
                              <span className="rounded bg-platform-canvas px-1.5 py-0.5 text-[10px] text-platform-fg-muted">
                                暂跳过
                              </span>
                            ) : null}
                            {isCurrent ? (
                              <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                                下一步
                              </span>
                            ) : null}
                            {inSession && !isCurrent ? (
                              <span className="rounded border border-primary/40 px-1.5 py-0.5 text-[10px] text-primary">
                                今日焦点
                              </span>
                            ) : null}
                            {node.skipAheadFolded ? (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                已掌握可略过
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-platform-fg-muted tabular-nums">
                          {node.estimatedMinutes}分
                        </span>
                      </button>

                      {node.skippable && node.status === 'pending' ? (
                        <button
                          type="button"
                          data-testid={`skip-detour-${node.nodeId}`}
                          onClick={() => onSkipDetour(node.nodeId)}
                          className="shrink-0 rounded border border-platform-border px-2 py-1 text-[11px] text-platform-fg-secondary hover:border-amber-400 hover:text-amber-300"
                        >
                          跳过补救
                        </button>
                      ) : null}
                    </div>
                  );
                }

                // Collapsible simulation stage group card
                const hasActiveChild = entry.nodes.some(
                  (n) => n.nodeId === selectedNodeId || n.nodeId === currentNodeId || sessionSet.has(n.nodeId),
                );
                const isExpanded = expandedGroups[entry.groupId] ?? hasActiveChild;
                const groupCompleted = entry.nodes.filter((n) => n.status === 'completed').length;

                return (
                  <div
                    key={entry.groupId}
                    className="rounded-lg border border-sky-500/30 bg-sky-500/5"
                    data-testid={`sim-group-${entry.groupId}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(entry.groupId)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                    >
                      <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-sky-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-sky-400" />
                        )}
                        <Ship className="h-4 w-4 text-sky-400" />
                        <span>{entry.groupTitle}</span>
                      </div>
                      <span className="text-[11px] text-sky-300 tabular-nums">
                        {groupCompleted}/{entry.nodes.length} 原子步 · {isExpanded ? '收起' : '展开全部步骤'}
                      </span>
                    </button>

                    {isExpanded ? (
                      <div className="grid gap-1.5 border-t border-sky-500/20 p-2 sm:grid-cols-2">
                        {entry.nodes.map((stepNode) => {
                          const selected = stepNode.nodeId === selectedNodeId;
                          const inSession = sessionSet.has(stepNode.nodeId);
                          return (
                            <button
                              key={stepNode.nodeId}
                              type="button"
                              data-testid={`path-node-${stepNode.nodeId}`}
                              onClick={() => onSelectNode(stepNode.nodeId)}
                              className={cn(
                                'flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition',
                                selected
                                  ? 'border-primary bg-primary/15 text-foreground'
                                  : inSession
                                    ? 'border-sky-400/50 bg-platform-surface text-foreground'
                                    : 'border-platform-border/60 bg-platform-surface/70 text-platform-fg-secondary hover:border-primary/40 hover:text-foreground',
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                {stepNode.status === 'completed' ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <Circle className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                                )}
                                <span className="truncate">{stepNode.title}</span>
                              </span>
                              <span className="shrink-0 text-[10px] text-platform-fg-muted">
                                {stepNode.estimatedMinutes}分
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
