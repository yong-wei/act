'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/platform/app-shell';
import { BrowserUpgradeNotice } from '@/components/shared/browser-upgrade-notice';
import {
  checkBrowserCompatibility,
  classifyBrowserCompatibilityFailure,
  createTimeoutSignal,
  isBrowserCompatibilityError,
  type BrowserCompatibilityReport,
} from '@/lib/browser-compatibility';

type BandwidthResult = {
  applicationMbps: number;
  modelMbps: number;
  combinedMbps: number;
  bytes: number;
  modelSource: string;
};
type ProbeRow = { ready: boolean; status: number; ms: number };

const SAMPLE_PATH = '/api/simulations/network/sample';
const RUNTIME_SAMPLE_PATH = '/api/simulations/network/sample?channel=runtime';

async function readDownload(url: string) {
  const timeoutSignal = createTimeoutSignal(30000);
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      credentials: 'omit',
      signal: timeoutSignal.signal,
    });
    if (!response.ok) throw new Error('测试数据暂时无法读取。');
    const body = await response.arrayBuffer();
    const declaredBytes = Number(response.headers.get('content-length'));
    const bytes = declaredBytes > 0 ? declaredBytes : body.byteLength;
    if (!bytes) throw new Error('测试数据为空。');
    return { bytes, finishedAt: performance.now(), url };
  } finally {
    timeoutSignal.cleanup();
  }
}

async function measureOnce(): Promise<BandwidthResult> {
  const started = performance.now();
  const [application, runtime] = await Promise.all([
    readDownload(SAMPLE_PATH),
    readDownload(RUNTIME_SAMPLE_PATH),
  ]);
  const elapsedS = Math.max((performance.now() - started) / 1000, 0.001);
  const mbps = (bytes: number, finishedAt: number) =>
    (bytes * 8) / 1_000_000 / Math.max((finishedAt - started) / 1000, 0.001);
  return {
    applicationMbps: mbps(application.bytes, application.finishedAt),
    modelMbps: mbps(runtime.bytes, runtime.finishedAt),
    combinedMbps: ((application.bytes + runtime.bytes) * 8) / 1_000_000 / elapsedS,
    bytes: application.bytes + runtime.bytes,
    modelSource: new URL(runtime.url, window.location.href).origin === window.location.origin ? '本站' : 'ESA',
  };
}

export default function NetworkCheckPage() {
  const [bandwidth, setBandwidth] = useState<BandwidthResult | null>(null);
  const [bandwidthNote, setBandwidthNote] = useState('尚未测试');
  const [probe, setProbe] = useState<ProbeRow[]>([]);
  const [dependenciesReady, setDependenciesReady] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [browserCompat, setBrowserCompat] = useState<BrowserCompatibilityReport | null>(null);

  useEffect(() => {
    setBrowserCompat(checkBrowserCompatibility('simulation'));
  }, []);

  async function runBandwidth() {
    setBusy(true);
    setBandwidthNote('正在同时读取平台与纯代码仿真通道…');
    try {
      await measureOnce();
      const samples = [await measureOnce(), await measureOnce(), await measureOnce()];
      samples.sort((a, b) => a.combinedMbps - b.combinedMbps);
      setBandwidth(samples[1]);
      setBandwidthNote(
        `显示三次有效取样的中位数，本次合计读取 ${samples[1].bytes} 字节，仿真模块来源为${samples[1].modelSource}。综合值按同一时间窗的两路下载字节计算。`,
      );
    } catch (error) {
      setBandwidth(null);
      const compatIssue = isBrowserCompatibilityError(error)
        ? { message: error.message }
        : classifyBrowserCompatibilityFailure(error, 'simulation');
      setBandwidthNote(
        compatIssue?.message ?? (error instanceof Error ? error.message : '带宽测试没有完成。'),
      );
    } finally {
      setBusy(false);
    }
  }

  async function runProbe(total: number) {
    setBusy(true);
    setProbe([]);
    setDependenciesReady(null);
    try {
      const dependencies = (async () => {
        const timeoutSignal = createTimeoutSignal(15000);
        try {
          const response = await fetch('/api/readyz', { cache: 'no-store', signal: timeoutSignal.signal });
          const value = await response.json() as { app?: boolean; db?: boolean; redis?: boolean };
          return response.ok && Boolean(value.app && value.db && value.redis);
        } catch {
          return false;
        } finally {
          timeoutSignal.cleanup();
        }
      })();
      const rows = await Promise.all(Array.from({ length: total }, async () => {
        const started = performance.now();
        const timeoutSignal = createTimeoutSignal(15000);
        try {
          const response = await fetch('/api/health', { cache: 'no-store', signal: timeoutSignal.signal });
          const value = await response.json() as { status?: string };
          return { status: response.status, ready: response.ok && value.status === 'ok', ms: Math.round(performance.now() - started) };
        } catch {
          return { status: 0, ready: false, ms: Math.round(performance.now() - started) };
        } finally {
          timeoutSignal.cleanup();
        }
      }));
      setProbe(rows);
      setDependenciesReady(await dependencies);
    } finally {
      setBusy(false);
    }
  }

  const available = probe.filter((row) => row.ready).length;
  const slowest = Math.max(0, ...probe.map((row) => row.ms));
  const metrics = [
    { label: '平台下载', value: bandwidth?.applicationMbps },
    { label: '仿真模块下载', value: bandwidth?.modelMbps },
    { label: '综合下载', value: bandwidth?.combinedMbps },
  ];

  return (
    <AppShell
      viewerRole="student"
      activeHref="/simulations"
      sidebarMode="collapsible"
      title="网络检查"
      subtitle="检查平台连接与纯代码仿真模块读取"
      breadcrumbs={[{ label: '首页', href: '/' }, { label: '虚拟仿真', href: '/simulations' }, { label: '网络检查' }]}
    >
      <main className="mx-auto max-w-5xl space-y-5">
        <section className="surface-card rounded-lg p-5" data-browser-compatibility-check>
          <h2 className="text-xl font-semibold">浏览器环境检查</h2>
          <p className="mt-2 text-sm leading-6 text-subtle">
            检查当前浏览器是否具备运行虚拟仿真实验与课堂同步所需的本地计算、存档、压缩传输与图形渲染能力。
          </p>
          {browserCompat ? (
            browserCompat.supported ? (
              <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-300" role="status">
                当前浏览器环境满足虚拟仿真实验与互动课堂运行要求。
              </p>
            ) : (
              <div className="mt-3">
                <BrowserUpgradeNotice
                  headline={browserCompat.headline}
                  advice={browserCompat.advice}
                  missingLabels={browserCompat.missingLabels}
                  variant="banner"
                />
              </div>
            )
          ) : (
            <p className="mt-3 text-sm text-subtle" role="status">正在检测当前浏览器环境…</p>
          )}
        </section>
        <section className="surface-card rounded-lg p-5" data-network-bandwidth>
          <h2 className="text-xl font-semibold">平台与仿真模块综合带宽</h2>
          <p className="mt-2 text-sm leading-6 text-subtle">
            平台负责登录和实验记录，纯代码船舶与海洋模块随同源脚本渠道加载。测试同时下载两路同源样本，帮助检查当前网络的实际读取速度。船舶运动由学生浏览器计算。
          </p>
          <button
            type="button"
            className="mt-4 h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
            onClick={() => { void runBandwidth(); }}
            disabled={busy}
          >
            测试当前连接
          </button>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <p className="text-sm text-subtle">{metric.label}</p>
                <p className="mt-1 text-2xl font-semibold" {...(metric.label === '综合下载' ? { 'data-bandwidth-mbps': true } : {})}>
                  {metric.value === undefined ? '—' : `${metric.value.toFixed(1)} Mbps`}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm leading-6" role="status">{bandwidthNote}</p>
        </section>
        <section className="surface-card rounded-lg p-5" data-network-concurrency>
          <h2 className="text-xl font-semibold">服务连接</h2>
          <p className="mt-2 text-sm leading-6 text-subtle">
            八路短请求检查应用连接，同时单次核验数据库、缓存与课程内容就绪状态。班级集中进入的安排需结合交付版本的持续负载实测。
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
              onClick={() => { void runProbe(1); }}
              disabled={busy}
            >
              检查当前连接
            </button>
            <button
              type="button"
              className="h-10 rounded-md border border-border px-4 text-sm disabled:opacity-60"
              onClick={() => { void runProbe(8); }}
              disabled={busy}
              data-run-concurrency
            >
              检查八路连接
            </button>
            <Link href="/simulations" className="inline-flex h-10 items-center text-sm text-primary">返回仿真目录</Link>
          </div>
          {probe.length ? (
            <div className="mt-4 text-sm" data-concurrency-summary role="status">
              <p>{probe.length} 路连接中 {available} 路就绪，最慢 {slowest} ms。</p>
              {dependenciesReady !== null ? <p>{dependenciesReady ? '数据库、缓存与课程内容就绪。' : '依赖就绪检查未通过，请稍后重试。'}</p> : null}
              <ul className="mt-2 space-y-1">
                {probe.map((row, index) => <li key={index}>{index + 1}. {row.ready ? '服务就绪' : `暂时不可用（${row.status || '连接失败'}）`} · {row.ms} ms</li>)}
              </ul>
            </div>
          ) : null}
        </section>
      </main>
    </AppShell>
  );
}
