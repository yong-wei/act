'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  Image as ImageIcon,
  Loader2,
  LogIn,
  Maximize2,
  Play,
  Presentation,
  Route,
  Sparkles,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import {
  requestClassroomConflictChoice,
  type ClassroomConflictIdentity,
} from '@/features/classroom/classroom-lifecycle-dialog';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import { lookupStudentClassroom } from '@/features/classroom/session/student-join-request';
import { useTeacherClassroomLauncher } from '@/features/teacher/teacher-classroom-launcher';
import type { RuntimeLessonEntryBundle } from '@/lib/course-bundle';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

import { buildClassroomEntryKonlingContext } from './konling-context';
import { ClassroomMotionRoot, StageRichText } from './motion-primitives';
import {
  isNativeDiagramSpec,
  NativeStageDiagram,
  resolveNativeDiagramId,
} from './native-stage-diagrams';
import { createNativeMediaCoordinator } from '../shared/lesson-entry-media-hub';
import {
  parseLessonMediaDeepLink,
  type LessonMediaDeepLink,
} from '../shared/lesson-media-deep-link';
import { resolveLessonMultimodalAssets } from '../shared/lesson-multimodal-catalog';
import { useResourceInteractionTracking } from '../hooks/useResourceInteractionTracking';

export interface UnifiedCourseEntryProps {
  initialRole?: string | null;
  routeSegment: string;
  presetKey: string;
  lessonRuntime: RuntimeLessonEntryBundle;
  manifest: InteractiveRuntimeManifest;
  subtitle?: string;
}

function normalizeRole(raw?: string | null): 'TEACHER' | 'ADMIN' | 'STUDENT' | null {
  const v = String(raw ?? '').trim().toUpperCase();
  if (v === 'TEACHER' || v === '教师') return 'TEACHER';
  if (v === 'ADMIN' || v === '管理员') return 'ADMIN';
  if (v === 'STUDENT' || v === '学生') return 'STUDENT';
  return null;
}

/**
 * Classroom 2.0 Streamlined Role-Focused Course Entry Page.
 * Clean single-screen role Hero (Teacher launch vs Student 6-digit join + Demo preview)
 * followed by a 3-Tab multimodal preview hub (differentiated intro film / route / podcast, board video, slides PDF & visuals).
 */
export function UnifiedCourseEntry({
  initialRole,
  routeSegment,
  presetKey,
  lessonRuntime,
  manifest,
  subtitle,
}: UnifiedCourseEntryProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();
  const teacherLauncher = useTeacherClassroomLauncher();
  const mediaCoordinator = useMemo(() => createNativeMediaCoordinator(), []);
  const [deepLink, setDeepLink] = useState<LessonMediaDeepLink | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setDeepLink(parseLessonMediaDeepLink(new URLSearchParams(window.location.search)));
    }
  }, []);

  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const courseVideoRef = useRef<HTMLVideoElement | null>(null);
  const podcastAudioRef = useRef<HTMLAudioElement | null>(null);
  const emittedThresholdsRef = useRef<Record<string, Set<number>>>({});
  const completedMediaRef = useRef<Set<string>>(new Set());

  const resourceTracker = useResourceInteractionTracking({
    resourceKey: `lesson-entry:${manifest.lessonId}:hub`,
    lessonKey: manifest.lessonId,
    surface: 'lesson_entry',
    pageType: 'resource',
    targetType: 'lesson_entry',
    targetId: manifest.lessonId,
    targetLabel: manifest.courseTitle,
    moduleId: manifest.lessonId,
    provider: 'unified-course-entry',
  });

  useEffect(() => {
    updatePageContext?.(buildClassroomEntryKonlingContext(manifest, subtitle));
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext, manifest, subtitle, updatePageContext]);

  const role = normalizeRole(session?.user?.role ?? initialRole);
  const isAdmin = role === 'ADMIN';
  const isTeacher = role === 'TEACHER' || isAdmin;

  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'route' | 'media'>('preview');
  const [mediaViewMode, setMediaViewMode] = useState<'infograph' | 'diagram'>('infograph');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; subtitle: string } | null>(null);
  const [podcastRate, setPodcastRate] = useState<1 | 1.25 | 1.5>(1);

  const multimodal = useMemo(
    () =>
      resolveLessonMultimodalAssets({
        lessonId: manifest.lessonId,
        mediaResources: lessonRuntime.mediaResources,
        manifestIntroVideoFilename: manifest.steps[0]?.mediaBridge?.introVideoFilename ?? null,
      }),
    [lessonRuntime.mediaResources, manifest.lessonId, manifest.steps],
  );

  const introVideoUrl = multimodal.introVideoUrl;
  const infographUrl = multimodal.infographUrl;
  const coverComicUrl = multimodal.coverComicUrl;

  useEffect(() => {
    if (!deepLink?.mediaId) return;
    if (deepLink.mediaId === `${manifest.lessonId}-intro-video` && introVideoUrl) {
      setActiveTab('preview');
    } else if (
      deepLink.mediaId === `${manifest.lessonId}-audio`
      || deepLink.mediaId === `${manifest.lessonId}-course`
      || deepLink.mediaId === `${manifest.lessonId}-slides`
    ) {
      setActiveTab('media');
    }
  }, [deepLink, introVideoUrl, manifest.lessonId]);

  useEffect(() => {
    if (podcastAudioRef.current) {
      podcastAudioRef.current.playbackRate = podcastRate;
    }
  }, [podcastRate, activeTab]);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    for (const el of [introVideoRef.current, courseVideoRef.current, podcastAudioRef.current]) {
      if (el) cleanups.push(mediaCoordinator.register(el));
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  }, [activeTab, introVideoUrl, mediaCoordinator]);

  useEffect(() => {
    if (!deepLink?.mediaId || deepLink.seconds === null || deepLink.seconds <= 0) return;
    let targetEl: HTMLMediaElement | null = null;
    if (deepLink.mediaId === `${manifest.lessonId}-intro-video` && activeTab === 'preview') {
      targetEl = introVideoRef.current;
    } else if (deepLink.mediaId === `${manifest.lessonId}-course` && activeTab === 'media') {
      targetEl = courseVideoRef.current;
    } else if (deepLink.mediaId === `${manifest.lessonId}-audio` && activeTab === 'media') {
      targetEl = podcastAudioRef.current;
    }
    if (!targetEl) return;
    const el = targetEl;
    const seekSec = deepLink.seconds;
    const applySeek = () => {
      const duration = Number.isFinite(el.duration) ? el.duration : null;
      const safeTarget = duration !== null ? Math.min(seekSec, Math.max(0, duration - 1)) : seekSec;
      try {
        el.currentTime = safeTarget;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch {
        // Retry once metadata loads.
      }
    };
    if (el.readyState >= 1) {
      applySeek();
      return;
    }
    el.addEventListener('loadedmetadata', applySeek, { once: true });
    if (el.preload === 'none') el.load();
    return () => el.removeEventListener('loadedmetadata', applySeek);
  }, [activeTab, deepLink, manifest.lessonId]);

  const handleTrackedPlay = (el: HTMLMediaElement | null, mediaId: string, kind: 'video' | 'audio', label: string) => {
    if (el) mediaCoordinator.play(el);
    resourceTracker.trackResourcePlay({
      resourceKey: `lesson-entry:${manifest.lessonId}:${mediaId}`,
      targetType: kind,
      targetId: mediaId,
      targetLabel: label,
    });
  };

  const handleTrackedTimeUpdate = (el: HTMLMediaElement | null, mediaId: string, kind: 'video' | 'audio', label: string) => {
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const pct = Math.min(100, Math.round((el.currentTime / el.duration) * 100));
    const durationMs = Math.round(el.currentTime * 1000);
    if (!emittedThresholdsRef.current[mediaId]) {
      emittedThresholdsRef.current[mediaId] = new Set();
    }
    for (const threshold of [25, 50, 75, 90]) {
      if (pct >= threshold && !emittedThresholdsRef.current[mediaId]!.has(threshold)) {
        emittedThresholdsRef.current[mediaId]!.add(threshold);
        resourceTracker.trackResourceProgress({
          resourceKey: `lesson-entry:${manifest.lessonId}:${mediaId}`,
          targetType: kind,
          targetId: mediaId,
          targetLabel: label,
          progressPercent: threshold,
          durationMs,
        });
      }
    }
    if (!completedMediaRef.current.has(mediaId) && pct >= 90 && el.currentTime >= 30) {
      completedMediaRef.current.add(mediaId);
      resourceTracker.trackResourceComplete({
        resourceKey: `lesson-entry:${manifest.lessonId}:${mediaId}`,
        targetType: kind,
        targetId: mediaId,
        targetLabel: label,
        durationMs,
        progressPercent: 100,
        completionMode: 'playback',
      });
    }
  };

  const summaryInfographMod = (() => {
    const lastStep = manifest.steps[manifest.steps.length - 1];
    return lastStep?.modules.find((m) =>
      Boolean(m.payload?.diagramId || m.payload?.diagramRef || isNativeDiagramSpec(m.payload?.diagramSpec)),
    ) ?? null;
  })();
  const summaryInfographSpec =
    summaryInfographMod && isNativeDiagramSpec(summaryInfographMod.payload?.diagramSpec)
      ? summaryInfographMod.payload.diagramSpec
      : null;
  const summaryInfographRef =
    summaryInfographMod && typeof summaryInfographMod.payload?.diagramRef === 'string'
      ? summaryInfographMod.payload.diagramRef
      : null;
  const nativeInfographId =
    (typeof summaryInfographMod?.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(summaryInfographMod.payload.diagramId, manifest.lessonId, 'step-13')
      : null)
    ?? resolveNativeDiagramId(`${manifest.lessonId}-info.png`, manifest.lessonId, 'step-13');
  const hasNativeSummaryDiagram = Boolean(summaryInfographSpec || summaryInfographRef || nativeInfographId);
  const demoHref = `/interactive-learning/courses/${routeSegment}/student/demo`;

  const handleTeacherLaunch = async (launchElement: HTMLElement) => {
    setError(null);
    if (!isAdmin) {
      teacherLauncher.launch(
        {
          sourcePresetKey: presetKey,
          preparePlanId: async () => {
            const res = await fetch('/api/teacher/preset-lessons/clone', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ presetKey }),
            });
            const data = (await res.json()) as { lessonPlanId?: string; error?: string };
            if (!res.ok || !data.lessonPlanId) {
              throw new Error(data.error || '预置教案准备失败，请重试');
            }
            return data.lessonPlanId;
          },
          onSessionReady: (sessionId) => {
            router.push(`/interactive-learning/courses/${routeSegment}/teacher/${sessionId}/waiting`);
          },
        },
        launchElement,
      );
      return;
    }

    setCreating(true);
    try {
      const preflightRes = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          launchContext: 'temporary',
          sourcePresetKey: presetKey,
        }),
      });
      const preflightData = (await preflightRes.json().catch(() => ({}))) as {
        existingSessionId?: string;
        requiresExplicitChoice?: boolean;
        classroomIdentity?: unknown;
        error?: string;
      };
      if (
        preflightRes.status === 409
        && preflightData.existingSessionId
        && preflightData.requiresExplicitChoice
      ) {
        setCreating(false);
        const choice = await requestClassroomConflictChoice({
          identity: preflightData.classroomIdentity as ClassroomConflictIdentity | undefined,
          message: preflightData.error,
        });
        if (choice === 'reuse') {
          router.push(`/interactive-learning/courses/${routeSegment}/teacher/${preflightData.existingSessionId}/waiting`);
          return;
        }
        if (choice !== 'new-session') return;
        setCreating(true);
      } else if (!preflightRes.ok && preflightRes.status !== 400) {
        throw new Error(preflightData.error || '课堂查重失败');
      }

      const cloneRes = await fetch('/api/teacher/preset-lessons/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presetKey }),
      });
      const cloneData = (await cloneRes.json().catch(() => ({}))) as { lessonPlanId?: string; error?: string };
      if (!cloneRes.ok || !cloneData.lessonPlanId) {
        throw new Error(cloneData.error || '预置教案准备失败，请重试');
      }

      const createRes = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: cloneData.lessonPlanId,
          launchContext: 'temporary',
          sourcePresetKey: presetKey,
          duplicateAction: 'new-session',
        }),
      });
      const createData = (await createRes.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!createRes.ok || !createData.id) {
        throw new Error(createData.error || '课堂创建失败');
      }

      router.push(`/interactive-learning/courses/${routeSegment}/teacher/${createData.id}/waiting`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '发起互动课堂失败');
    } finally {
      setCreating(false);
    }
  };

  const handleStudentJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = joinCode.trim();
    if (cleaned.length !== 6) {
      setError('请输入教师投影显示的 6 位课堂口令');
      return;
    }
    setJoining(true);
    try {
      const res = await lookupStudentClassroom(cleaned);
      const data = (await res.json()) as { studentHref?: string; error?: string };
      if (!res.ok || !data.studentHref) {
        if (res.status === 401 || res.status === 403) {
          router.push(`/login?callbackUrl=${encodeURIComponent(`/interactive-learning/courses/${routeSegment}`)}`);
          return;
        }
        throw new Error(data.error || '未找到该课堂口令对应的活跃课堂');
      }
      router.push(data.studentHref);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加入课堂失败');
    } finally {
      setJoining(false);
    }
  };

  const overviewTags = lessonRuntime.graphOverlay?.nodes?.slice(0, 5).map((n) => n.name) ?? [];

  return (
    <div
      data-classroom-stage=""
      data-testid="unified-course-entry"
      className="classroom-stage-grid min-h-screen w-full"
    >
      {/* Top minimal bar */}
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--stage-surface)',
          borderColor: 'var(--stage-border)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link
            href="/interactive-learning"
            className="inline-flex items-center gap-2 text-sm font-semibold"
            style={{ color: 'var(--stage-ink-muted)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            返回互动课程目录
          </Link>
          <div className="flex items-center gap-3">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--stage-accent-soft)',
                color: 'var(--stage-accent)',
              }}
            >
              {isAdmin ? '管理员视角' : isTeacher ? '教师视角' : role === 'STUDENT' ? '学生视角' : '访客体验'}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        {/* Role-Focused Single-Screen Hero */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="classroom-stage-surface flex flex-col justify-between gap-6 rounded-3xl p-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold tracking-wider" style={{ backgroundColor: 'var(--stage-accent-soft)', color: 'var(--stage-accent)' }}>
                <Sparkles className="h-3.5 w-3.5" />
                自动控制原理 · 16:9 动态互动演播课 · 共 {manifest.steps.length} 幕
              </div>

              <h1 className="text-4xl leading-tight font-extrabold tracking-tight" style={{ color: 'var(--stage-ink-strong)' }}>
                {manifest.courseTitle}
              </h1>

              {subtitle && (
                <p className="text-base leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                  {subtitle}
                </p>
              )}

              {overviewTags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {overviewTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                      style={{ backgroundColor: 'var(--stage-surface-elevated)', color: 'var(--stage-ink-muted)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold" style={{ color: 'var(--stage-ink-subtle)' }}>
              <span>✓ 支持双屏教师演讲控制台</span>
              <span>{manifest.lessonId === '1-1' ? '✓ 远洋船舶静特性交互实验' : '✓ 高精度实时动态直拖仿真'}</span>
              <span>✓ 课后自动转只读复盘模式</span>
            </div>
          </div>

          {/* Right: Single Primary Action Card scoped strictly to viewer role */}
          <div className="classroom-stage-surface-focus flex flex-col justify-between gap-5 rounded-3xl p-7 lg:col-span-5">
            {isTeacher ? (
              <div data-testid="entry-teacher-action" className="flex h-full flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
                    {isAdmin ? '管理员临时课堂入口' : '教师授课入口'}
                  </div>
                  <h2 className="text-2xl font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                    {isAdmin ? '发起临时互动课堂' : '一键发起互动课堂'}
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                    {isAdmin
                      ? '本次课堂不绑定班级，将以临时课堂创建并生成课堂码，进入候场大屏与 16:9 投影主舞台。'
                      : '生成大屏扫码候场海报，开启 16:9 投影主舞台与双屏演讲者控制台，全班作答与懂惑脉冲实时聚合。'}
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={(e) => void handleTeacherLaunch(e.currentTarget)}
                    data-testid="entry-launch-classroom-btn"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white shadow-md disabled:opacity-60"
                    style={{ backgroundColor: 'var(--stage-accent)' }}
                  >
                    {creating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Presentation className="h-5 w-5" />}
                    {isAdmin
                      ? creating
                        ? '正在创建临时课堂…'
                        : '发起临时互动课堂（进入候场大屏）'
                      : '发起互动课堂（进入候场大屏）'}
                  </button>
                  <Link
                    href={demoHref}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold"
                    style={{ borderColor: 'var(--stage-border-strong)', color: 'var(--stage-ink)' }}
                  >
                    <Play className="h-4 w-4" />
                    课前演练与内容预览
                  </Link>
                  <Link
                    href={`/interactive-learning/handouts/${manifest.lessonId}`}
                    data-testid="entry-handout-reader-link"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm font-bold"
                    style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-accent)' }}
                  >
                    <BookOpen className="h-4 w-4" />
                    阅读本讲全互动讲义
                  </Link>
                </div>
              </div>
            ) : (
              <div data-testid="entry-student-action" className="flex h-full flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
                    {role === 'STUDENT' ? '学生入班入口' : '进入课堂或体验预览'}
                  </div>
                  <h2 className="text-2xl font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                    输入 6 位课堂口令加入
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                    与大屏同步推进每一拍动画、拖动参数画布并提交作答；结课后原链接自动进入课后复盘模式。
                  </p>
                </div>

                <form onSubmit={(e) => void handleStudentJoin(e)} className="space-y-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/[^0-9A-Za-z]/g, '').toUpperCase())}
                    placeholder="输入 6 位口令"
                    aria-label="6 位课堂口令"
                    className="w-full rounded-2xl border px-4 py-3.5 text-center font-mono text-2xl font-black tracking-[0.28em]"
                    style={{
                      backgroundColor: 'var(--stage-bg)',
                      borderColor: 'var(--stage-border-strong)',
                      color: 'var(--stage-ink-strong)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={joining}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-bold text-white disabled:opacity-60"
                    style={{ backgroundColor: 'var(--stage-accent)' }}
                  >
                    {joining ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
                    加入互动课堂
                  </button>
                </form>

                <div className="space-y-2">
                  <Link
                    href={demoHref}
                    data-testid="entry-demo-preview-link"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold"
                    style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink)' }}
                  >
                    <Play className="h-4 w-4" />
                    免登录自由体验演示模式
                  </Link>
                  <Link
                    href={`/interactive-learning/handouts/${manifest.lessonId}`}
                    data-testid="entry-handout-reader-link"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm font-bold"
                    style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-accent)' }}
                  >
                    <BookOpen className="h-4 w-4" />
                    阅读本讲全互动讲义
                  </Link>
                </div>
              </div>
            )}

            {error && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}
              >
                {error}
              </div>
            )}
          </div>
        </section>

        {/* 3-Tab Multimodal Preview Hub */}
        <section className="classroom-stage-surface overflow-hidden rounded-3xl">
          <div className="flex flex-wrap border-b px-4" style={{ borderColor: 'var(--stage-border)' }}>
            {[
              { id: 'preview' as const, label: multimodal.introTabLabel, icon: Film },
              { id: 'route' as const, label: `全课演进路线 (${manifest.steps.length} 幕)`, icon: Route },
              { id: 'media' as const, label: '播客·板书微课与图解资料', icon: Headphones },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`course-entry-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className="inline-flex items-center gap-2 border-b-2 px-5 py-4 text-sm font-bold transition-colors"
                  style={{
                    borderColor: active ? 'var(--stage-accent)' : 'transparent',
                    color: active ? 'var(--stage-accent)' : 'var(--stage-ink-muted)',
                  }}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-7">
            {activeTab === 'preview' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="overflow-hidden rounded-2xl border md:col-span-7" style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}>
                  {introVideoUrl ? (
                    <video
                      ref={introVideoRef}
                      src={introVideoUrl}
                      poster={multimodal.introPosterUrl ?? undefined}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() =>
                        handleTrackedPlay(
                          introVideoRef.current,
                          `${manifest.lessonId}-intro-video`,
                          'video',
                          multimodal.introTabLabel,
                        )
                      }
                      onTimeUpdate={() =>
                        handleTrackedTimeUpdate(
                          introVideoRef.current,
                          `${manifest.lessonId}-intro-video`,
                          'video',
                          multimodal.introTabLabel,
                        )
                      }
                      className="aspect-video w-full bg-slate-950 object-contain"
                    >
                      {multimodal.introCaptionsVttUrl && (
                        <track
                          kind="captions"
                          src={multimodal.introCaptionsVttUrl}
                          srcLang="zh-CN"
                          label="中文字幕"
                          default
                        />
                      )}
                    </video>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: coverComicUrl,
                          title: `${manifest.courseTitle} · 情景导入漫画`,
                          subtitle: '通过情景导入漫画先看清核心工程冲突，再切换图解板书串讲微课或直接进入第 1 幕。',
                        })
                      }
                      className="group relative block aspect-video w-full overflow-hidden bg-slate-950 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverComicUrl}
                        alt={`${manifest.courseTitle} 情景导入漫画`}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                        <Maximize2 className="h-3.5 w-3.5" />
                        点击放大漫画
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex flex-col justify-between gap-4 md:col-span-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold" style={{ color: 'var(--stage-amber)' }}>
                      <BookOpen className="h-4 w-4" />
                      <span>{multimodal.introBadgeLabel}</span>
                      {multimodal.introDurationLabel && (
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[11px]"
                          style={{ backgroundColor: 'var(--stage-amber-soft)', color: 'var(--stage-amber)' }}
                        >
                          {multimodal.introDurationLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold">{manifest.steps[0]?.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                      {multimodal.introStorySummary
                        ?? manifest.steps[0]?.handoutDrawer?.summary
                        ?? '先通过课程情景建立物理直觉，再带着核心问题进入课堂互动探究。'}
                    </p>
                    <p
                      className="rounded-xl border px-3 py-2 text-xs leading-relaxed"
                      style={{
                        borderColor: 'var(--stage-border)',
                        backgroundColor: 'var(--stage-bg)',
                        color: 'var(--stage-ink-muted)',
                      }}
                    >
                      {multimodal.introTier === 'digital-human-film'
                        ? '分工提示：本片以连续工程故事线与数字人出镜建立物理直觉；如需公式板书与体系复盘，请切换至右侧「播客·板书微课与图解资料」。'
                        : multimodal.introTier === 'comic-and-course'
                          ? '本课无独立叙事短片，建议先看左侧情景导入漫画，再点击下方按钮观看「图解板书串讲微课」建立完整主线。'
                          : '分工提示：本短片用于课前破冰提问；完整板书串讲微课与《闲聊自控》播客位于右侧「播客·板书微课与图解资料」。'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={demoHref}
                      className="inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--stage-accent)' }}
                    >
                      直接进入第 1 幕预览 →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveTab('media')}
                      className="inline-flex w-fit items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold"
                      style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink)' }}
                    >
                      <Headphones className="h-3.5 w-3.5" />
                      {multimodal.introTier === 'comic-and-course' ? '观看图解板书串讲' : '查看播客与板书微课'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'route' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {manifest.steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="flex items-start gap-3 rounded-2xl border p-4"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
                      style={{ backgroundColor: 'var(--stage-accent-soft)', color: 'var(--stage-accent)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-sm font-bold"><StageRichText text={step.title} /></div>
                      <div className="mt-1 text-xs" style={{ color: 'var(--stage-ink-subtle)' }}>
                        {step.beats?.length ? `${step.beats.length} 拍动态演播` : '单幕精讲'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-6">
                {/* Row 1: Podcast + Course Walkthrough Video */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Podcast */}
                  <div
                    className="flex flex-col justify-between gap-4 rounded-2xl border p-5 lg:col-span-5"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{ backgroundColor: 'var(--stage-accent-soft)', color: 'var(--stage-accent)' }}
                        >
                          <Headphones className="h-3.5 w-3.5" />
                          《闲聊自控》伴读播客
                        </span>
                        <div className="flex items-center gap-1">
                          {([1, 1.25, 1.5] as const).map((rate) => (
                            <button
                              key={rate}
                              type="button"
                              onClick={() => setPodcastRate(rate)}
                              className="rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: podcastRate === rate ? 'var(--stage-accent)' : 'transparent',
                                color: podcastRate === rate ? '#ffffff' : 'var(--stage-ink-muted)',
                              }}
                            >
                              {rate}x
                            </button>
                          ))}
                        </div>
                      </div>
                      <h3 className="text-base font-bold">洛嘉 × 思稳 双人对话拆解</h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                        适合碎片时间先听直觉，再对照互动讲义中的公式与例题查漏补缺。
                      </p>
                    </div>
                    <audio
                      ref={podcastAudioRef}
                      controls
                      preload="none"
                      src={multimodal.podcastAudioUrl}
                      onPlay={() =>
                        handleTrackedPlay(
                          podcastAudioRef.current,
                          `${manifest.lessonId}-audio`,
                          'audio',
                          '《闲聊自控》双人伴读播客',
                        )
                      }
                      onTimeUpdate={() =>
                        handleTrackedTimeUpdate(
                          podcastAudioRef.current,
                          `${manifest.lessonId}-audio`,
                          'audio',
                          '《闲聊自控》双人伴读播客',
                        )
                      }
                      className="w-full"
                    />
                    <div className="flex items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--stage-border)' }}>
                      <span className="text-xs font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>
                        配套图解课件讲义（PDF 版）
                      </span>
                      <a
                        href={multimodal.slidesPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="course-entry-slides-pdf-link"
                        className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors"
                        style={{ borderColor: 'var(--stage-border-strong)', color: 'var(--stage-ink)' }}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        打开课件 PDF
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    </div>
                  </div>

                  {/* Course Walkthrough Video */}
                  <div
                    className="space-y-3 rounded-2xl border p-5 lg:col-span-7"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold"
                        style={{ backgroundColor: 'var(--stage-amber-soft)', color: 'var(--stage-amber)' }}
                      >
                        <Presentation className="h-3.5 w-3.5" />
                        图解板书串讲微课 · 体系梳理
                      </span>
                      <span className="text-xs" style={{ color: 'var(--stage-ink-subtle)' }}>
                        侧重定义边界与公式脉络复盘
                      </span>
                    </div>
                    <video
                      ref={courseVideoRef}
                      src={multimodal.courseVideoUrl}
                      poster={multimodal.coursePosterUrl}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() =>
                        handleTrackedPlay(
                          courseVideoRef.current,
                          `${manifest.lessonId}-course`,
                          'video',
                          '图解板书串讲微课',
                        )
                      }
                      onTimeUpdate={() =>
                        handleTrackedTimeUpdate(
                          courseVideoRef.current,
                          `${manifest.lessonId}-course`,
                          'video',
                          '图解板书串讲微课',
                        )
                      }
                      className="aspect-video w-full rounded-xl bg-slate-950 object-contain"
                    />
                  </div>
                </div>

                {/* Row 2: Visual Memory Pair (Cover Comic + 1-Page Infograph + Optional Native Vector Diagram) */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div
                    className="space-y-3 rounded-2xl border p-4"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                        <ImageIcon className="h-4 w-4" style={{ color: 'var(--stage-accent)' }} />
                        情景导入四格漫画
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            src: coverComicUrl,
                            title: `${manifest.courseTitle} · 情景导入四格漫画`,
                            subtitle: '课前快速抓住工程矛盾与角色冲突，激发探究动机。',
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: 'var(--stage-accent)' }}
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        放大查看
                      </button>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverComicUrl}
                      alt={`${manifest.courseTitle} 情景导入漫画`}
                      onClick={() =>
                        setLightboxImage({
                          src: coverComicUrl,
                          title: `${manifest.courseTitle} · 情景导入四格漫画`,
                          subtitle: '课前快速抓住工程矛盾与角色冲突，激发探究动机。',
                        })
                      }
                      className="h-64 w-full cursor-zoom-in rounded-xl border bg-slate-950/5 object-contain"
                      style={{ borderColor: 'var(--stage-border)' }}
                    />
                  </div>

                  <div
                    className="space-y-3 rounded-2xl border p-4"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                        <Sparkles className="h-4 w-4" style={{ color: 'var(--stage-amber)' }} />
                        一页知识总结信息图
                      </span>
                      <div className="flex items-center gap-2">
                        {hasNativeSummaryDiagram && (
                          <div className="inline-flex rounded-lg border p-0.5 text-[11px]" style={{ borderColor: 'var(--stage-border)' }}>
                            <button
                              type="button"
                              onClick={() => setMediaViewMode('infograph')}
                              className="rounded px-2 py-0.5 font-bold"
                              style={{
                                backgroundColor: mediaViewMode === 'infograph' ? 'var(--stage-accent)' : 'transparent',
                                color: mediaViewMode === 'infograph' ? '#ffffff' : 'var(--stage-ink-muted)',
                              }}
                            >
                              信息图
                            </button>
                            <button
                              type="button"
                              onClick={() => setMediaViewMode('diagram')}
                              className="rounded px-2 py-0.5 font-bold"
                              style={{
                                backgroundColor: mediaViewMode === 'diagram' ? 'var(--stage-accent)' : 'transparent',
                                color: mediaViewMode === 'diagram' ? '#ffffff' : 'var(--stage-ink-muted)',
                              }}
                            >
                              矢量总结
                            </button>
                          </div>
                        )}
                        {mediaViewMode === 'infograph' && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxImage({
                                src: infographUrl,
                                title: `${manifest.courseTitle} · 一页知识总结信息图`,
                                subtitle: '一页式串联核心概念、公式与适用边界，适合课后速览与考前复盘。',
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold"
                            style={{ color: 'var(--stage-accent)' }}
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            放大查看
                          </button>
                        )}
                      </div>
                    </div>
                    {mediaViewMode === 'diagram' && hasNativeSummaryDiagram ? (
                      <ClassroomMotionRoot>
                        <div className="h-64 w-full overflow-hidden rounded-xl border p-2" style={{ borderColor: 'var(--stage-border)' }}>
                          <NativeStageDiagram
                            diagramId={nativeInfographId}
                            diagramRef={summaryInfographRef}
                            spec={summaryInfographSpec}
                            beatIndex={0}
                          />
                        </div>
                      </ClassroomMotionRoot>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={infographUrl}
                        alt={`${manifest.courseTitle} 一页知识信息图`}
                        onClick={() =>
                          setLightboxImage({
                            src: infographUrl,
                            title: `${manifest.courseTitle} · 一页知识总结信息图`,
                            subtitle: '一页式串联核心概念、公式与适用边界，适合课后速览与考前复盘。',
                          })
                        }
                        className="h-64 w-full cursor-zoom-in rounded-xl border bg-slate-950/5 object-contain"
                        style={{ borderColor: 'var(--stage-border)' }}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
            style={{ backgroundColor: 'var(--stage-surface)', borderColor: 'var(--stage-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b px-5 py-4" style={{ borderColor: 'var(--stage-border)' }}>
              <div>
                <h3 className="text-base font-bold">{lightboxImage.title}</h3>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--stage-ink-muted)' }}>
                  {lightboxImage.subtitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭大图预览"
                onClick={() => setLightboxImage(null)}
                className="rounded-xl border p-1.5"
                style={{ borderColor: 'var(--stage-border)' }}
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
      {teacherLauncher.dialog}
    </div>
  );
}
