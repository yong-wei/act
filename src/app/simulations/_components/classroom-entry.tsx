'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BrowserUpgradeNotice } from '@/components/shared/browser-upgrade-notice';
import { clearIlabOriginSessionStorage, stripIlabUrlParams } from '@/features/ilab/client-grant';
import {
  checkBrowserCompatibility,
  classifyBrowserCompatibilityFailure,
  createBrowserUuid,
  createTimeoutSignal,
  type TimeoutSignalHandle,
} from '@/lib/browser-compatibility';

let browserId: string | undefined;
function getBrowserId() {
  if (browserId) return browserId;
  try {
    const key = 'act-simulation-entry-browser';
    const stored = localStorage.getItem(key);
    browserId = stored && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(stored)
      ? stored : createBrowserUuid();
    localStorage.setItem(key, browserId);
  } catch {
    browserId ??= createBrowserUuid();
  }
  return browserId;
}

const exchanges = new Map<string, Promise<void>>();
function holdIlabGrant(ticket: string) {
  let exchange = exchanges.get(ticket);
  if (!exchange) {
    exchange = fetch('/api/ilab/grant', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket }),
    }).then(async response => {
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? '实验空间票据暂时无法确认。');
      }
    }).finally(() => exchanges.delete(ticket));
    exchanges.set(ticket, exchange);
  }
  return exchange;
}

export function ClassroomEntry({
  children,
  ticket,
  onAdmitted,
}: {
  children: (useGrant: boolean) => ReactNode;
  ticket?: string;
  onAdmitted?: () => void;
}) {
  const [admitted, setAdmitted] = useState(false);
  const [useGrant, setUseGrant] = useState(false);
  const [message, setMessage] = useState('正在确认入场顺序。');
  const [compatibilityIssue, setCompatibilityIssue] = useState<{
    headline: string;
    advice: string;
    missingLabels: readonly string[];
  } | null>(null);
  const onAdmittedRef = useRef(onAdmitted);
  onAdmittedRef.current = onAdmitted;
  useEffect(() => {
    const compat = checkBrowserCompatibility('simulation');
    if (!compat.supported) {
      setCompatibilityIssue({
        headline: compat.headline,
        advice: compat.advice,
        missingLabels: compat.missingLabels,
      });
      return;
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let ticketHeld = false;
    async function requestEntry() {
      let delay = 5000;
      let timeoutSignal: TimeoutSignalHandle | null = null;
      try {
        timeoutSignal = createTimeoutSignal(8000, [controller.signal]);
        const response = await fetch('/api/simulations/network/classroom-entry', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ browserId: getBrowserId() }),
          signal: timeoutSignal.signal,
        });
        const state = await response.json() as { admitted?: boolean; retryAfterMs?: number };
        if (controller.signal.aborted) return;
        if (state.admitted) {
          onAdmittedRef.current?.();
          setAdmitted(true);
          return;
        }
        if (ticket && !ticketHeld) {
          try { await holdIlabGrant(ticket); }
          catch (error) {
            if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : '实验空间票据暂时无法确认。');
            return;
          }
          if (controller.signal.aborted) return;
          clearIlabOriginSessionStorage();
          window.history.replaceState(null, '', stripIlabUrlParams(location.pathname, location.search));
          ticketHeld = true;
          setUseGrant(true);
        }
        delay = Math.max(750, state.retryAfterMs ?? delay);
        setMessage(response.ok ? '正在分批入场，轮到时会自动打开实验。' : '入场连接暂未就绪，正在重试。');
      } catch (error) {
        if (controller.signal.aborted) return;
        const issue = classifyBrowserCompatibilityFailure(error, 'simulation');
        if (issue) {
          setCompatibilityIssue(issue);
          return;
        }
        setMessage('入场连接暂未就绪，正在重试。');
      } finally {
        timeoutSignal?.cleanup();
      }
      timer = setTimeout(() => void requestEntry(), delay + Math.random() * 400);
    }
    void requestEntry();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [ticket]);
  if (compatibilityIssue) {
    return (
      <BrowserUpgradeNotice
        headline={compatibilityIssue.headline}
        advice={compatibilityIssue.advice}
        missingLabels={compatibilityIssue.missingLabels}
        variant="card"
      />
    );
  }
  if (admitted) return children(useGrant);
  return <div role="status" aria-live="polite" className="flex min-h-56 items-center justify-center">{message}</div>;
}
