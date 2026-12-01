'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SimulationFeedbackTone = 'danger' | 'warning' | 'success' | 'info';

const TONE_STYLES: Record<
  SimulationFeedbackTone,
  { title: string; container: string; iconWrap: string; button: string }
> = {
  danger: {
    title: '操作未执行，请先处理异常',
    container:
      'border-rose-500/50 bg-rose-50/95 text-rose-950 shadow-[0_14px_36px_-10px_rgba(244,63,94,0.28)] dark:border-rose-500/60 dark:bg-rose-950/95 dark:text-rose-50 dark:shadow-[0_14px_36px_-10px_rgba(244,63,94,0.45)]',
    iconWrap: 'text-rose-600 dark:text-rose-300',
    button:
      'border-rose-500/40 bg-rose-500/15 text-rose-950 hover:bg-rose-500/25 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-50 dark:hover:bg-rose-500/35',
  },
  warning: {
    title: '操作提示',
    container:
      'border-amber-500/55 bg-amber-50/95 text-amber-950 shadow-[0_14px_36px_-10px_rgba(245,158,11,0.28)] dark:border-amber-500/60 dark:bg-amber-950/95 dark:text-amber-50 dark:shadow-[0_14px_36px_-10px_rgba(245,158,11,0.4)]',
    iconWrap: 'text-amber-600 dark:text-amber-300',
    button:
      'border-amber-600/35 bg-amber-500/15 text-amber-950 hover:bg-amber-500/25 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-50 dark:hover:bg-amber-500/35',
  },
  success: {
    title: '操作已完成',
    container:
      'border-emerald-500/50 bg-emerald-50/95 text-emerald-950 shadow-[0_14px_36px_-10px_rgba(16,185,129,0.26)] dark:border-emerald-500/60 dark:bg-emerald-950/95 dark:text-emerald-50 dark:shadow-[0_14px_36px_-10px_rgba(16,185,129,0.4)]',
    iconWrap: 'text-emerald-600 dark:text-emerald-300',
    button:
      'border-emerald-600/35 bg-emerald-500/15 text-emerald-950 hover:bg-emerald-500/25 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-50 dark:hover:bg-emerald-500/35',
  },
  info: {
    title: '状态提示',
    container:
      'border-sky-500/50 bg-sky-50/95 text-slate-900 shadow-[0_14px_36px_-10px_rgba(14,165,233,0.26)] dark:border-sky-500/60 dark:bg-slate-950/95 dark:text-sky-50 dark:shadow-[0_14px_36px_-10px_rgba(14,165,233,0.4)]',
    iconWrap: 'text-sky-600 dark:text-sky-300',
    button:
      'border-sky-600/35 bg-sky-500/15 text-slate-900 hover:bg-sky-500/25 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-50 dark:hover:bg-sky-500/35',
  },
};

export function SimulationActionAlert({
  message,
  tone = 'warning',
  triggerSeq,
  onDismiss,
}: {
  message: string;
  tone?: SimulationFeedbackTone;
  triggerSeq: number;
  onDismiss?: () => void;
}) {
  const [dismissedSeq, setDismissedSeq] = useState(0);

  useEffect(() => {
    if (triggerSeq <= 0 || !message.trim()) return;
    // triggerSeq 递增时即便上次已关闭过，也要立即重新弹出
    setDismissedSeq(0);
  }, [triggerSeq, message]);

  if (triggerSeq <= 0 || !message.trim() || dismissedSeq >= triggerSeq) {
    return null;
  }

  const style = TONE_STYLES[tone];
  const Icon =
    tone === 'danger' ? AlertCircle : tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertTriangle;

  const handleClose = () => {
    setDismissedSeq(triggerSeq);
    onDismiss?.();
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-sim-action-alert
      data-sim-alert-tone={tone}
      className={cn(
        'pointer-events-auto fixed left-1/2 top-20 z-50 flex w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 items-start gap-3 rounded-xl border px-4 py-3 text-xs backdrop-blur-md transition-all',
        style.container,
      )}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', style.iconWrap)} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold tracking-wide">{style.title}</p>
        <p className="leading-5 opacity-95">{message}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleClose}
          data-sim-action-alert-dismiss
          className={cn('rounded-md border px-2 py-1 text-[11px] font-medium transition', style.button)}
        >
          我知道了
        </button>
        <button
          type="button"
          aria-label="关闭提示"
          onClick={handleClose}
          className="rounded p-1 opacity-75 transition hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
