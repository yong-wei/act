'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';

import { resolveLessonMultimodalAssets } from '../shared/lesson-multimodal-catalog';

export interface HandoutMultimodalBarProps {
  lessonId: string;
  lessonTitle: string;
  /** True when active classroom anti-spoiler or locked exercises are active. */
  lockedForQuiz?: boolean;
  /** Opens the video drawer automatically when `?companion=video` is present. */
  initialCompanion?: string;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

export function HandoutMultimodalBar({
  lessonId,
  lessonTitle,
  lockedForQuiz = false,
  initialCompanion,
}: HandoutMultimodalBarProps) {
  const assets = useMemo(
    () => resolveLessonMultimodalAssets({ lessonId }),
    [lessonId],
  );

  const [audioBarOpen, setAudioBarOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioRate, setAudioRate] = useState<(typeof SPEED_OPTIONS)[number]>(1);
  const [videoDrawerOpen, setVideoDrawerOpen] = useState(initialCompanion === 'video');
  const [videoMode, setVideoMode] = useState<'intro' | 'course'>(
    assets.isExt || !assets.introVideoUrl ? 'course' : 'intro',
  );
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; subtitle: string } | null>(null);
  const [comicAvailable, setComicAvailable] = useState(true);
  const [infoAvailable, setInfoAvailable] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = audioRate;
    }
  }, [audioRate, audioBarOpen]);

  useEffect(() => {
    if (initialCompanion === 'video' && !lockedForQuiz) {
      setVideoDrawerOpen(true);
    }
  }, [initialCompanion, lockedForQuiz]);

  const toggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    if (el.paused) {
      void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  };

  const activeVideoUrl = videoMode === 'intro' && assets.introVideoUrl
    ? assets.introVideoUrl
    : assets.courseVideoUrl;

  const activeVideoPoster = videoMode === 'intro' && assets.introVideoUrl
    ? (assets.introPosterUrl ?? undefined)
    : assets.coursePosterUrl;

  return (
    <>
      <section
        data-testid="handout-multimodal-bar"
        className="mb-8 rounded-2xl border p-4 print:hidden"
        style={{
          backgroundColor: 'var(--handout-surface)',
          borderColor: 'var(--handout-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{
                backgroundColor: 'var(--handout-accent-soft)',
                color: 'var(--handout-accent)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              {assets.isExt ? '纯线上拓展伴学台' : '多模态伴学栏'}
            </span>
            <span className="text-xs" style={{ color: 'var(--handout-ink-muted)' }}>
              {assets.isExt
                ? '含板书串讲主微课、《闲聊自控》播客、图解课件与视觉总结双图'
                : '支持边听播客边读公式，并对照视频与课件快速复盘'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Podcast mini-bar toggle */}
            <button
              type="button"
              data-testid="handout-toggle-podcast-btn"
              onClick={() => setAudioBarOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: audioBarOpen ? 'var(--handout-accent-soft)' : 'var(--handout-surface-elevated)',
                borderColor: audioBarOpen ? 'var(--handout-accent-border)' : 'var(--handout-border)',
                color: audioBarOpen ? 'var(--handout-accent)' : 'var(--handout-ink)',
              }}
            >
              <Headphones className="h-3.5 w-3.5" />
              边听边读播客
              {audioBarOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {/* Video drawer toggle (hidden during active quiz anti-spoiler lock) */}
            {!lockedForQuiz && (
              <button
                type="button"
                data-testid="handout-toggle-video-btn"
                onClick={() => setVideoDrawerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: videoDrawerOpen ? 'var(--handout-accent-soft)' : 'var(--handout-surface-elevated)',
                  borderColor: videoDrawerOpen ? 'var(--handout-accent-border)' : 'var(--handout-border)',
                  color: videoDrawerOpen ? 'var(--handout-accent)' : 'var(--handout-ink)',
                }}
              >
                <Film className="h-3.5 w-3.5" />
                {assets.isExt ? '线上主讲微课' : '配套视频微课'}
                {videoDrawerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            )}

            {/* Slides PDF link (never PPTX) */}
            {!lockedForQuiz && (
              <a
                href={assets.slidesPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="handout-slides-pdf-link"
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--handout-surface-elevated)',
                  borderColor: 'var(--handout-border)',
                  color: 'var(--handout-ink)',
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                图解课件 (PDF)
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            )}

            {/* Cover comic lightbox */}
            {comicAvailable && (
              <button
                type="button"
                data-testid="handout-open-comic-btn"
                onClick={() =>
                  setLightboxImage({
                    src: assets.coverComicUrl,
                    title: `${lessonTitle} · 情景导入漫画`,
                    subtitle: '先从生活与工程现场画面抓住矛盾，再进入推导与定量分析。',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--handout-surface-elevated)',
                  borderColor: 'var(--handout-border)',
                  color: 'var(--handout-ink)',
                }}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                情景漫画
              </button>
            )}

            {/* Infograph lightbox (hidden when lockedForQuiz to avoid spoilers) */}
            {!lockedForQuiz && infoAvailable && (
              <button
                type="button"
                data-testid="handout-open-infograph-btn"
                onClick={() =>
                  setLightboxImage({
                    src: assets.infographUrl,
                    title: `${lessonTitle} · 一页知识信息图`,
                    subtitle: '一页式串联核心概念、适用前提与易错边界，适合收官复盘。',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--handout-surface-elevated)',
                  borderColor: 'var(--handout-border)',
                  color: 'var(--handout-ink)',
                }}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                知识信息图
              </button>
            )}
          </div>
        </div>

        {/* Hidden preload probes for image availability */}
        <div className="hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.coverComicUrl} alt="" onError={() => setComicAvailable(false)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.infographUrl} alt="" onError={() => setInfoAvailable(false)} />
        </div>

        {/* Collapsible Podcast Player Bar */}
        {audioBarOpen && (
          <div
            className="mt-3 flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--handout-surface-elevated)',
              borderColor: 'var(--handout-border)',
            }}
          >
            <button
              type="button"
              onClick={toggleAudioPlay}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: 'var(--handout-accent)' }}
              aria-label={audioPlaying ? '暂停播客' : '播放播客'}
            >
              {audioPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                  《闲聊自控》双人伴读播客 · 洛嘉 × 思稳
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setAudioRate(rate)}
                      className="rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-colors"
                      style={{
                        backgroundColor: audioRate === rate ? 'var(--handout-accent)' : 'transparent',
                        color: audioRate === rate ? '#ffffff' : 'var(--handout-ink-muted)',
                      }}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>
              <audio
                ref={audioRef}
                controls
                preload="none"
                src={assets.podcastAudioUrl}
                onPlay={() => {
                  if (videoRef.current && !videoRef.current.paused) {
                    videoRef.current.pause();
                  }
                  setAudioPlaying(true);
                }}
                onPause={() => setAudioPlaying(false)}
                onEnded={() => setAudioPlaying(false)}
                className="h-8 w-full"
              />
            </div>
          </div>
        )}

        {/* Collapsible Video Drawer */}
        {videoDrawerOpen && !lockedForQuiz && (
          <div
            className="mt-3 space-y-3 rounded-xl border p-3"
            style={{
              backgroundColor: 'var(--handout-surface-elevated)',
              borderColor: 'var(--handout-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {assets.introVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setVideoMode('intro')}
                    className="rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: videoMode === 'intro' ? 'var(--handout-accent)' : 'var(--handout-surface)',
                      borderColor: videoMode === 'intro' ? 'var(--handout-accent)' : 'var(--handout-border)',
                      color: videoMode === 'intro' ? '#ffffff' : 'var(--handout-ink)',
                    }}
                  >
                    {assets.introTabLabel}
                    {assets.introDurationLabel ? ` · ${assets.introDurationLabel}` : ''}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setVideoMode('course')}
                  className="rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: videoMode === 'course' || !assets.introVideoUrl
                      ? 'var(--handout-accent)'
                      : 'var(--handout-surface)',
                    borderColor: videoMode === 'course' || !assets.introVideoUrl
                      ? 'var(--handout-accent)'
                      : 'var(--handout-border)',
                    color: videoMode === 'course' || !assets.introVideoUrl
                      ? '#ffffff'
                      : 'var(--handout-ink)',
                  }}
                >
                  图解板书串讲微课
                </button>
              </div>
              <span className="text-[11px]" style={{ color: 'var(--handout-ink-muted)' }}>
                {videoMode === 'intro' && assets.introVideoUrl
                  ? assets.introBadgeLabel
                  : '体系梳理 · 定义边界与推导复盘'}
              </span>
            </div>

            <video
              key={activeVideoUrl}
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              poster={activeVideoPoster}
              src={activeVideoUrl}
              onPlay={() => {
                if (audioRef.current && !audioRef.current.paused) {
                  audioRef.current.pause();
                }
              }}
              className="aspect-video w-full rounded-xl bg-slate-950 object-contain"
            >
              {videoMode === 'intro' && assets.introCaptionsVttUrl && (
                <track
                  kind="captions"
                  src={assets.introCaptionsVttUrl}
                  srcLang="zh-CN"
                  label="中文字幕"
                  default
                />
              )}
            </video>
          </div>
        )}
      </section>

      {/* High-resolution Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm print:hidden"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--handout-surface)',
              borderColor: 'var(--handout-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between gap-4 border-b px-5 py-4"
              style={{ borderColor: 'var(--handout-border)' }}
            >
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                  {lightboxImage.title}
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--handout-ink-muted)' }}>
                  {lightboxImage.subtitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭大图预览"
                onClick={() => setLightboxImage(null)}
                className="rounded-xl border p-1.5 transition-colors hover:opacity-80"
                style={{ borderColor: 'var(--handout-border)', color: 'var(--handout-ink)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-auto p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                className="mx-auto max-h-[75vh] w-auto rounded-2xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
