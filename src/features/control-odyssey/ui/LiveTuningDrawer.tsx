'use client';

import React from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TuningPanel } from './TuningPanel';

interface LiveTuningDrawerProps {
  open: boolean;
  onClose: () => void;
  isArenaAssigned?: boolean;
}

export const LiveTuningDrawer: React.FC<LiveTuningDrawerProps> = ({
  open,
  onClose,
  isArenaAssigned = false,
}) => {
  if (!open || isArenaAssigned) return null;

  return (
    <aside
      aria-label="实时调参抽屉"
      className="absolute inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-border bg-card/95 shadow-2xl backdrop-blur-xl animate-in slide-in-from-right duration-200"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">实时在线调参 (快捷键 T)</h3>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={onClose}
          aria-label="关闭实时调参"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="border-b border-border bg-primary/5 px-4 py-2 text-[11px] text-muted-foreground">
        在潜航途中微调参数将立即生效，并按实际步序完整记录进航行轨迹中。
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <TuningPanel
          variant="drawer"
          showBlockDiagram={false}
          isArenaAssigned={isArenaAssigned}
        />
      </div>
    </aside>
  );
};
