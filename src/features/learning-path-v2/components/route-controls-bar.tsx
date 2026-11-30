'use client';

import { useState } from 'react';
import { Clock, Compass, Sparkles, TrendingUp, Wrench, Zap } from 'lucide-react';

import type { LearningPathRecordV2 } from '../repository';
import type { PathArchetype, SessionLensMinutes } from '../types';
import { cn } from '@/lib/utils';

interface RouteControlsBarProps {
  pathRecord: LearningPathRecordV2;
  updating: boolean;
  onSwitchArchetype: (archetype: PathArchetype) => void;
  onSwitchSessionMinutes: (minutes: SessionLensMinutes) => void;
  onEvolutionAction: (action: 'adopt' | 'dismiss' | 'extend_next') => void;
}

const ARCHETYPES: Array<{
  id: PathArchetype;
  label: string;
  desc: string;
  icon: typeof Wrench;
}> = [
  { id: 'pbl-engineering', label: '工程实战派', desc: '实船仿真为主，理论随用随补', icon: Wrench },
  { id: 'systematic-mastery', label: '系统精学派', desc: '讲义精读+互动+实船闭环', icon: Compass },
  { id: 'diagnostic-sprint', label: '高效突破派', desc: '已会跳过，聚焦核心短板', icon: Zap },
];

const SESSION_OPTIONS: SessionLensMinutes[] = [25, 45, 90];

export function RouteControlsBar({
  pathRecord,
  updating,
  onSwitchArchetype,
  onSwitchSessionMinutes,
  onEvolutionAction,
}: RouteControlsBarProps) {
  const [showDiff, setShowDiff] = useState(false);
  const { payload, narrative, progress } = pathRecord;
  const evolution = payload.pendingEvolution;
  const extension = payload.nextExtensionSuggestion;

  return (
    <div className="space-y-3" data-learning-path-controls="true">
      <div className="rounded-xl border border-platform-border bg-platform-surface p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-foreground">{pathRecord.title}</h1>
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary tabular-nums">
                已达标 {progress.completed}/{progress.total} 步 · {progress.percent}%
                {progress.skipped > 0 ? ` · 暂跳过 ${progress.skipped}` : ''}
              </span>
            </div>
            <p className="text-xs text-platform-fg-secondary">{pathRecord.description}</p>
            {narrative?.routeIntro ? (
              <p
                className="pt-1 text-xs leading-5 text-primary/90 transition-opacity duration-500"
                data-learning-path-narrative="route-intro"
              >
                {narrative.routeIntro}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* 3 模式随时无阻断切换 */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-platform-border bg-platform-canvas-muted p-1">
              {ARCHETYPES.map((item) => {
                const Icon = item.icon;
                const active = payload.archetype === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={updating}
                    title={item.desc}
                    data-testid={`archetype-btn-${item.id}`}
                    onClick={() => onSwitchArchetype(item.id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-platform-fg-secondary hover:text-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Session Lens 今日时间窗 */}
            <div className="flex items-center gap-1 rounded-lg border border-platform-border bg-platform-canvas-muted p-1">
              <span className="inline-flex items-center gap-1 px-2 text-[11px] text-platform-fg-muted">
                <Clock className="h-3 w-3" />
                今日时间窗
              </span>
              {SESSION_OPTIONS.map((mins) => {
                const active = payload.sessionMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={updating}
                    data-testid={`session-lens-${mins}`}
                    onClick={() => onSwitchSessionMinutes(mins)}
                    className={cn(
                      'rounded px-2 py-1 text-xs font-medium tabular-nums transition',
                      active
                        ? 'bg-primary/20 text-primary'
                        : 'text-platform-fg-secondary hover:text-foreground',
                    )}
                  >
                    {mins}分
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tier 2 温和演进对比横幅 */}
      {evolution ? (
        <div
          className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3"
          data-learning-path-evolution-banner="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                已为你优化后续步骤（已完成部分保持锁定）
              </div>
              <p className="text-xs text-platform-fg-secondary">{evolution.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDiff((v) => !v)}
                className="rounded-lg border border-platform-border bg-platform-surface px-2.5 py-1 text-xs text-platform-fg-secondary hover:text-foreground"
              >
                {showDiff ? '收起对比' : '查看前后差异'}
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => onEvolutionAction('dismiss')}
                className="rounded-lg border border-platform-border bg-platform-surface px-2.5 py-1 text-xs text-platform-fg-secondary hover:text-foreground"
              >
                暂不调整
              </button>
              <button
                type="button"
                disabled={updating}
                data-testid="adopt-evolution-btn"
                onClick={() => onEvolutionAction('adopt')}
                className="rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
              >
                一键应用后续优化
              </button>
            </div>
          </div>
          {showDiff ? (
            <div className="mt-3 grid gap-2 border-t border-primary/20 pt-2 text-xs sm:grid-cols-2">
              <div>
                <p className="font-medium text-foreground">建议精简 ({evolution.removedNodeIds.length} 步)</p>
                <p className="text-platform-fg-secondary">已有高掌握度证据的重复小节将被折叠跳过</p>
              </div>
              <div>
                <p className="font-medium text-foreground">增补强化 ({evolution.addedNodes.length} 步)</p>
                <ul className="mt-1 space-y-0.5 text-platform-fg-secondary">
                  {evolution.addedNodes.map((n) => (
                    <li key={n.nodeId}>+ {n.title}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 路线完成后的下一阶段无缝衔接横幅 */}
      {extension ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3"
          data-learning-path-extension-banner="true"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5" />
              {extension.title}
            </div>
            <p className="text-xs text-platform-fg-secondary">{extension.description}</p>
          </div>
          <button
            type="button"
            disabled={updating}
            data-testid="extend-next-stage-btn"
            onClick={() => onEvolutionAction('extend_next')}
            className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-medium text-slate-950 transition hover:bg-emerald-400"
          >
            无缝开启下一阶段
          </button>
        </div>
      ) : null}
    </div>
  );
}
