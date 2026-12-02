'use client';

export interface WorkbenchMetricItem {
  id: string;
  label: string;
  valueText: string;
  status?: 'good' | 'warn' | 'bad' | 'official-only' | 'neutral';
  hint?: string;
}

function statusClass(status: WorkbenchMetricItem['status']) {
  if (status === 'good') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200';
  }
  if (status === 'warn') {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200';
  }
  if (status === 'bad') {
    return 'border-destructive/40 bg-destructive/10 text-destructive';
  }
  if (status === 'official-only') {
    return 'border-primary/30 bg-primary/10 text-primary';
  }
  return 'border-border bg-card/80 text-foreground';
}

export function WorkbenchMetricStrip({
  items,
  title = '实时工程指标',
}: {
  items: WorkbenchMetricItem[];
  title?: string;
}) {
  return (
    <section className="surface-card rounded-lg border border-border p-4" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span className="text-xs text-subtle">控制引擎本地预览（正式成绩以官方评测为准）</span>
      </div>
      <dl className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {items.map((item) => (
          <div
            key={item.id}
            className={`rounded-md border px-3 py-2.5 ${statusClass(item.status)}`}
          >
            <dt className="text-[11px] font-medium opacity-80">{item.label}</dt>
            <dd className="mt-1 font-mono text-sm font-semibold">{item.valueText}</dd>
            {item.hint ? <p className="mt-1 text-[11px] opacity-75">{item.hint}</p> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
