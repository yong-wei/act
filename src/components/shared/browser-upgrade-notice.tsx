'use client';

import type { ReactNode } from 'react';
import { BROWSER_UPGRADE_ADVICE } from '@/lib/browser-compatibility';

export interface BrowserUpgradeNoticeProps {
  headline: string;
  advice?: string;
  missingLabels?: readonly string[];
  variant?: 'card' | 'banner';
  action?: ReactNode;
}

export function BrowserUpgradeNotice({
  headline,
  advice = BROWSER_UPGRADE_ADVICE,
  missingLabels = [],
  variant = 'card',
  action,
}: BrowserUpgradeNoticeProps) {
  if (variant === 'banner') {
    return (
      <section
        role="alert"
        data-browser-compatibility-notice="banner"
        className="surface-card rounded-lg border border-amber-500/50 bg-amber-500/10 p-4 text-sm leading-6 text-amber-950 dark:text-amber-100"
      >
        <p className="font-semibold">{headline}</p>
        <p className="mt-1">{advice}</p>
        {missingLabels.length > 0 ? (
          <p className="mt-1.5 text-xs opacity-85">
            当前环境缺少：{missingLabels.join('、')}
          </p>
        ) : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </section>
    );
  }

  return (
    <div
      role="alert"
      data-browser-compatibility-notice="card"
      className="mx-auto my-8 flex max-w-xl flex-col gap-3 rounded-lg border border-amber-500/50 bg-card p-6 text-sm leading-6 shadow-sm"
    >
      <h2 className="text-base font-semibold text-foreground">{headline}</h2>
      <p className="text-muted-foreground">{advice}</p>
      {missingLabels.length > 0 ? (
        <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          当前环境缺少：{missingLabels.join('、')}
        </p>
      ) : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
