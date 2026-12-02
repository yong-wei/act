'use client';

import { useState } from 'react';
import { BookmarkPlus, Eye, Pin, RotateCcw, Trash2 } from 'lucide-react';

import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';
import type { WorkbenchCloudSyncMode } from '../persistence/use-workbench-cloud-persistence';

interface WorkbenchSnapshotBarProps {
  syncMode: WorkbenchCloudSyncMode;
  syncStatusLabel: string;
  snapshots: ControlWorkbenchSnapshotRecord[];
  selectedCompareSnapshotId: string | null;
  canSaveCurrent: boolean;
  onSaveSnapshot: (name: string) => Promise<void>;
  onRestoreSnapshot: (snapshot: ControlWorkbenchSnapshotRecord) => void;
  onSelectCompare: (snapshotId: string | null) => void;
  onTogglePin: (snapshotId: string, pinned: boolean) => Promise<void>;
  onDeleteSnapshot: (snapshotId: string) => Promise<void>;
}

export function WorkbenchSnapshotBar({
  syncMode,
  syncStatusLabel,
  snapshots,
  selectedCompareSnapshotId,
  canSaveCurrent,
  onSaveSnapshot,
  onRestoreSnapshot,
  onSelectCompare,
  onTogglePin,
  onDeleteSnapshot,
}: WorkbenchSnapshotBarProps) {
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed || !canSaveCurrent || saving) return;
    setSaving(true);
    try {
      await onSaveSnapshot(trimmed);
      setNameInput('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="surface-card rounded-lg border border-border p-3 text-sm"
      aria-label="方案快照与对比"
      data-workbench-sync-mode={syncMode}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-foreground">方案快照</span>
        <span className="text-[11px] text-subtle">{syncStatusLabel}</span>
      </div>

      <div className="mt-2.5 flex gap-2">
        <input
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
          placeholder="输入方案名称（如：低超调版本）"
          aria-label="方案快照名称"
          className="h-9 min-w-0 flex-1 rounded-md border border-border bg-background px-2.5 text-xs text-foreground outline-none transition focus:border-primary"
        />
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={!canSaveCurrent || !nameInput.trim() || saving}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          保存
        </button>
      </div>

      {snapshots.length === 0 ? (
        <p className="mt-2.5 text-xs text-subtle">
          暂无已保存快照；保存当前参数后可在响应图中叠加对比。
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {snapshots.map((snapshot) => {
            const comparing = selectedCompareSnapshotId === snapshot.id;
            return (
              <li
                key={snapshot.id}
                className={`rounded-md border p-2.5 text-xs ${
                  comparing
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border/80 bg-background/60 text-foreground'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{snapshot.name}</p>
                    <p className="mt-0.5 text-[11px] text-subtle">
                      {snapshot.preset} · {new Date(snapshot.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectCompare(comparing ? null : snapshot.id)}
                      aria-label={comparing ? `取消对比 ${snapshot.name}` : `叠加对比 ${snapshot.name}`}
                      title={comparing ? '取消对比' : '曲线叠加对比'}
                      className={`inline-flex h-7 items-center gap-1 rounded border px-1.5 text-[11px] ${
                        comparing
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:border-primary'
                      }`}
                    >
                      <Eye className="h-3 w-3" />
                      {comparing ? '对比中' : '对比'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestoreSnapshot(snapshot)}
                      aria-label={`恢复 ${snapshot.name}`}
                      title="恢复参数到当前工作台"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-card text-foreground hover:border-primary"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onTogglePin(snapshot.id, !snapshot.pinned)}
                      aria-label={snapshot.pinned ? `取消置顶 ${snapshot.name}` : `置顶 ${snapshot.name}`}
                      title={snapshot.pinned ? '取消置顶' : '置顶'}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded border ${
                        snapshot.pinned
                          ? 'border-primary text-primary'
                          : 'border-border text-subtle hover:text-foreground'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteSnapshot(snapshot.id)}
                      aria-label={`删除 ${snapshot.name}`}
                      title="删除快照"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-subtle hover:border-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
