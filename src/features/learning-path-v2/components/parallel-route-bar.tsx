'use client';

import { Layers, Plus, Trash2 } from 'lucide-react';

import type { LearningPathRecordV2 } from '../repository';
import { cn } from '@/lib/utils';

interface ParallelRouteBarProps {
  paths: LearningPathRecordV2[];
  activePathId: string | null;
  showLaunchpad: boolean;
  onSelectPath: (id: string) => void;
  onToggleLaunchpad: () => void;
  onDeletePath: (id: string) => void;
}

export function ParallelRouteBar({
  paths,
  activePathId,
  showLaunchpad,
  onSelectPath,
  onToggleLaunchpad,
  onDeletePath,
}: ParallelRouteBarProps) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-platform-border bg-platform-surface px-4 py-3"
      data-learning-path-parallel-bar="true"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-platform-fg-secondary">
          <Layers className="h-3.5 w-3.5 text-primary" />
          并行路线 ({paths.length})
        </span>
        {paths.map((item) => {
          const isCurrent = !showLaunchpad && item.id === activePathId;
          return (
            <div
              key={item.id}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition',
                isCurrent
                  ? 'border-primary/60 bg-primary/10 text-foreground'
                  : 'border-platform-border bg-platform-canvas-muted text-platform-fg-secondary hover:border-primary/40 hover:text-foreground',
              )}
            >
              <button
                type="button"
                onClick={() => onSelectPath(item.id)}
                className="flex items-center gap-2 font-medium"
              >
                <span className="max-w-[180px] truncate">{item.title}</span>
                <span className="rounded bg-platform-surface px-1.5 py-0.5 text-[11px] tabular-nums">
                  {item.progress.percent}%
                  {item.progress.skipped > 0 ? ` (跳过${item.progress.skipped})` : ''}
                </span>
              </button>
              <button
                type="button"
                aria-label={`删除路线 ${item.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePath(item.id);
                }}
                className="ml-1 rounded p-0.5 text-platform-fg-muted hover:bg-destructive/15 hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleLaunchpad}
        data-testid="learning-path-new-route-btn"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition',
          showLaunchpad
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/20',
        )}
      >
        <Plus className="h-3.5 w-3.5" />
        {showLaunchpad && paths.length > 0 ? '返回当前路线' : '新建并行路线'}
      </button>
    </div>
  );
}
