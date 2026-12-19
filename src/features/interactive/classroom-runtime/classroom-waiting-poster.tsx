'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as QRCode from 'qrcode/lib/browser';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Film,
  Maximize2,
  Play,
  Users,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import { buildClassroomJoinUrl } from '@/features/interactive/shared/teacher-join-qr-dialog';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

import { buildClassroomEntryKonlingContext } from './konling-context';

export interface ClassroomWaitingPosterProps {
  routeSegment: string;
  sessionId: string;
  manifest: InteractiveRuntimeManifest;
  mediaBaseUrl: string;
}

export function ClassroomWaitingPoster({
  routeSegment,
  sessionId,
  manifest,
  mediaBaseUrl,
}: ClassroomWaitingPosterProps) {
  const router = useRouter();
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    updatePageContext?.(buildClassroomEntryKonlingContext(manifest, '教师候场大屏与课堂入班准备页'));
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext, manifest, updatePageContext]);
  const [joinedCount, setJoinedCount] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [showWarmupVideo, setShowWarmupVideo] = useState(false);
  const [qrExpanded, setQrExpanded] = useState(false);

  const courseHref = `/interactive-learning/courses/${routeSegment}`;
  const stageHref = `${courseHref}/teacher/${sessionId}`;
  const consoleHref = `${courseHref}/teacher/${sessionId}/console`;

  const introVideoFilename = manifest.steps[0]?.mediaBridge?.introVideoFilename;
  const introVideoUrl = introVideoFilename
    ? `${mediaBaseUrl.replace(/\/$/, '')}/${introVideoFilename}`
    : null;

  const joinUrl = useMemo(() => {
    if (!joinCode || typeof window === 'undefined') return '';
    return buildClassroomJoinUrl(joinCode, window.location.origin);
  }, [joinCode]);

  const refresh = useCallback(async () => {
    try {
      const [sessRes, telRes] = await Promise.all([
        fetch(`/api/session/${sessionId}`, { cache: 'no-store' }),
        fetch(`/api/session/${sessionId}/telemetry`, { cache: 'no-store' }),
      ]);
      if (sessRes.ok) {
        const s = (await sessRes.json()) as { joinCode?: string; status?: string };
        if (s.joinCode) setJoinCode(s.joinCode.trim());
      }
      if (telRes.ok) {
        const t = (await telRes.json()) as { telemetry?: { totalJoined?: number } };
        if (typeof t.telemetry?.totalJoined === 'number') {
          setJoinedCount(t.telemetry.totalJoined);
        }
      }
    } catch {
      // Ignore transient poll errors
    }
  }, [sessionId]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 3000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!joinUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(joinUrl, {
      width: 960,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then((url) => {
      if (!cancelled) setQrDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  useEffect(() => {
    if (!qrExpanded) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQrExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrExpanded]);

  const handleStartClass = async () => {
    setStarting(true);
    try {
      await fetch(`/api/session/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
    } finally {
      router.push(stageHref);
    }
  };

  const handleOpenConsole = () => {
    window.open(consoleHref, `classroom-console-${sessionId}`, 'width=1360,height=860,noopener');
  };

  const handleCopyCode = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      data-classroom-stage=""
      data-testid="classroom-waiting-poster"
      className="classroom-stage-grid fixed inset-0 z-50 flex h-screen w-screen flex-col justify-between overflow-hidden p-8"
    >
      {/* Top minimal header */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push(courseHref)}
          className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
            color: 'var(--stage-ink)',
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          返回课程页
        </button>

        <div className="flex items-center gap-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-bold"
            style={{
              backgroundColor: 'var(--stage-stable-soft)',
              borderColor: 'var(--stage-stable-border)',
              color: 'var(--stage-stable)',
            }}
          >
            <Users className="h-4 w-4" />
            已入班 {joinedCount} 人
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)}
            aria-label="全屏投影"
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
              color: 'var(--stage-ink)',
            }}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Center hero poster */}
      <main className="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-12 items-center gap-8 py-4">
        <div className="col-span-6 flex flex-col gap-5">
          <span
            className="w-fit rounded-full px-4 py-1.5 text-xs font-bold tracking-widest uppercase"
            style={{
              backgroundColor: 'var(--stage-accent-soft)',
              color: 'var(--stage-accent)',
            }}
          >
            自动控制原理 · 互动课堂候场
          </span>

          <h1
            className="text-4xl leading-tight font-extrabold tracking-tight xl:text-5xl"
            style={{ color: 'var(--stage-ink-strong)' }}
          >
            {manifest.courseTitle}
          </h1>

          <p className="max-w-xl text-lg leading-relaxed xl:text-xl" style={{ color: 'var(--stage-ink-muted)' }}>
            请使用手机、平板或笔记本扫码加入本堂互动课，或在课程页输入下方 6 位课堂口令。
          </p>

          {/* High-contrast join code */}
          <div
            className="classroom-stage-surface flex items-center justify-between gap-4 rounded-2xl px-6 py-5"
          >
            <div>
              <div className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--stage-ink-subtle)' }}>
                课堂加入口令
              </div>
              <div
                data-testid="waiting-join-code"
                className="mt-1 font-mono text-6xl font-black tracking-[0.22em] whitespace-nowrap xl:text-7xl"
                style={{ color: 'var(--stage-accent)' }}
              >
                {joinCode || '------'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--stage-surface-elevated)',
                borderColor: 'var(--stage-border)',
              }}
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              {copied ? '已复制' : '复制口令'}
            </button>
          </div>

          {/* Primary action row */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={starting}
              onClick={() => void handleStartClass()}
              data-testid="start-classroom-btn"
              className="inline-flex items-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold text-white shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60 xl:text-lg"
              style={{ backgroundColor: 'var(--stage-accent)' }}
            >
              <Play className="h-5 w-5 fill-current" />
              {starting ? '正在启动主屏…' : '开始上课（进入 16:9 演播主屏）'}
            </button>

            <button
              type="button"
              onClick={handleOpenConsole}
              data-testid="open-presenter-console-btn"
              className="inline-flex items-center gap-2 rounded-2xl border px-5 py-4 text-sm font-bold xl:text-base"
              style={{
                backgroundColor: 'var(--stage-surface)',
                borderColor: 'var(--stage-border-strong)',
                color: 'var(--stage-ink-strong)',
              }}
            >
              <ExternalLink className="h-5 w-5" style={{ color: 'var(--stage-accent)' }} />
              打开副屏控制台
            </button>

            {introVideoUrl && (
              <button
                type="button"
                onClick={() => setShowWarmupVideo((v) => !v)}
                className="inline-flex items-center gap-2 rounded-2xl border px-5 py-4 text-sm font-semibold xl:text-base"
                style={{
                  backgroundColor: 'var(--stage-surface-elevated)',
                  borderColor: 'var(--stage-border)',
                  color: 'var(--stage-ink)',
                }}
              >
                <Film className="h-5 w-5" style={{ color: 'var(--stage-amber)' }} />
                {showWarmupVideo ? '返回扫码海报' : '播放 3 分钟热身短片'}
              </button>
            )}
          </div>
        </div>

        {/* Right QR poster or warm-up video */}
        <div className="col-span-6 flex items-center justify-center">
          {showWarmupVideo && introVideoUrl ? (
            <div className="classroom-stage-surface w-full overflow-hidden rounded-3xl p-4">
              <video
                src={introVideoUrl}
                controls
                autoPlay
                playsInline
                className="aspect-video w-full rounded-2xl bg-slate-950 object-contain"
              />
            </div>
          ) : (
            <div className="classroom-stage-surface flex flex-col items-center gap-4 rounded-3xl p-6 text-center shadow-xl sm:p-8">
              <button
                type="button"
                onClick={() => setQrExpanded(true)}
                aria-label="放大全屏扫码海报"
                className="group rounded-3xl bg-white p-4 shadow-md transition-transform hover:scale-[1.01] sm:p-5"
              >
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt="扫码加入课堂"
                    className="h-[min(58vh,40vw,540px)] w-[min(58vh,40vw,540px)] object-contain"
                  />
                ) : (
                  <div className="flex h-[min(58vh,40vw,540px)] w-[min(58vh,40vw,540px)] items-center justify-center text-sm text-slate-500">
                    正在生成课堂二维码…
                  </div>
                )}
              </button>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="text-base font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                  微信 / 浏览器扫一扫，立即同步进入课堂
                </div>
                <button
                  type="button"
                  onClick={() => setQrExpanded(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
                  style={{
                    borderColor: 'var(--stage-accent-border)',
                    backgroundColor: 'var(--stage-accent-soft)',
                    color: 'var(--stage-accent)',
                  }}
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  点击放大全屏扫码
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {qrExpanded && (
        <div
          data-testid="waiting-qr-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.86)', backdropFilter: 'blur(8px)' }}
          onClick={() => setQrExpanded(false)}
        >
          <div
            className="classroom-stage-surface flex max-h-[94vh] max-w-[94vw] flex-col items-center gap-6 rounded-3xl p-6 text-center shadow-2xl sm:p-8 lg:flex-row lg:gap-10 lg:text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {qrDataUrl && (
              <div className="shrink-0 rounded-3xl bg-white p-4 shadow-xl sm:p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="课堂全屏二维码"
                  className="h-[min(56vh,80vw)] w-[min(56vh,80vw)] object-contain lg:h-[min(72vh,56vw,720px)] lg:w-[min(72vh,56vw,720px)]"
                />
              </div>
            )}
            <div className="flex max-w-sm flex-col items-center gap-5 lg:items-start">
              <div className="flex w-full items-center justify-between gap-4">
                <span className="text-base font-bold tracking-widest uppercase sm:text-lg" style={{ color: 'var(--stage-accent)' }}>
                  扫码或输入口令加入本堂课
                </span>
                <button
                  type="button"
                  onClick={() => setQrExpanded(false)}
                  aria-label="关闭全屏二维码"
                  className="rounded-lg p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--stage-ink-muted)' }}>
                  6 位课堂加入口令
                </div>
                <div
                  className="font-mono text-6xl font-black tracking-[0.22em] whitespace-nowrap xl:text-7xl"
                  style={{ color: 'var(--stage-accent)' }}
                >
                  {joinCode || '------'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrExpanded(false)}
                className="rounded-xl border px-6 py-2.5 text-sm font-bold sm:text-base"
                style={{ borderColor: 'var(--stage-border)' }}
              >
                关闭浮层 (Esc)
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="flex items-center justify-between text-xs" style={{ color: 'var(--stage-ink-subtle)' }}>
        <span>支持翻页笔单键逐拍推进 · 双屏外接自动同步 · 深色/浅色自由切换</span>
        <span>共 {manifest.steps.length} 幕互动演播</span>
      </footer>
    </div>
  );
}
