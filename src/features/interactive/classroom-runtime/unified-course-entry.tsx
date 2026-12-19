'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Film,
  Headphones,
  Loader2,
  LogIn,
  Play,
  Presentation,
  Route,
  Sparkles,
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
 * followed by a compact 3-Tab preview hub (3-min intro & handout / 13-step route / podcast & assets).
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

  const mediaBase = `/course-runtime/lessons/${manifest.lessonId}/media`;
  const introVideoFilename = manifest.steps[0]?.mediaBridge?.introVideoFilename ?? null;
  const introVideoUrl = introVideoFilename ? `${mediaBase}/${introVideoFilename}` : null;
  const step0DiagramMod = manifest.steps[0]?.modules.find((m) =>
    Boolean(m.payload?.diagramId || m.payload?.diagramRef || isNativeDiagramSpec(m.payload?.diagramSpec)),
  );
  const step0DiagramId =
    (typeof step0DiagramMod?.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(step0DiagramMod.payload.diagramId, manifest.lessonId, manifest.steps[0]?.id)
      : null)
    ?? resolveNativeDiagramId(manifest.steps[0]?.mediaBridge?.fallbackComicSrc, manifest.lessonId, manifest.steps[0]?.id);
  const step0DiagramRef =
    step0DiagramMod && typeof step0DiagramMod.payload?.diagramRef === 'string'
      ? step0DiagramMod.payload.diagramRef
      : null;
  const step0DiagramSpec =
    step0DiagramMod && isNativeDiagramSpec(step0DiagramMod.payload?.diagramSpec)
      ? step0DiagramMod.payload.diagramSpec
      : null;
  const infographUrl = manifest.lessonId === '1-1' ? null : `${mediaBase}/${manifest.lessonId}-info.png`;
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
    ?? resolveNativeDiagramId(
      manifest.lessonId === '1-1' ? undefined : `${manifest.lessonId}-info.png`,
      manifest.lessonId,
      'step-13',
    );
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

        {/* Compact 3-Tab Preview Hub */}
        <section className="classroom-stage-surface overflow-hidden rounded-3xl">
          <div className="flex border-b px-4" style={{ borderColor: 'var(--stage-border)' }}>
            {[
              { id: 'preview' as const, label: '3 分钟微预习', icon: Film },
              { id: 'route' as const, label: `全课演进路线 (${manifest.steps.length} 幕)`, icon: Route },
              { id: 'media' as const, label: '知识信息图与资料', icon: Headphones },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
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
                      src={introVideoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-video w-full bg-slate-950 object-contain"
                    />
                  ) : (step0DiagramId || step0DiagramRef || step0DiagramSpec) ? (
                    <ClassroomMotionRoot>
                      <div className="aspect-video w-full p-2">
                        <NativeStageDiagram
                          diagramId={step0DiagramId}
                          diagramRef={step0DiagramRef}
                          spec={step0DiagramSpec}
                          beatIndex={0}
                        />
                      </div>
                    </ClassroomMotionRoot>
                  ) : (
                    <div className="flex aspect-video items-center justify-center p-6 text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                      {manifest.steps[0]?.title}
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-between gap-4 md:col-span-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase" style={{ color: 'var(--stage-amber)' }}>
                      <BookOpen className="h-4 w-4" />
                      课前 3 分钟导学要点
                    </div>
                    <h3 className="text-lg font-bold">{manifest.steps[0]?.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                      {manifest.steps[0]?.handoutDrawer?.summary ?? '先通过课程情景图示建立物理直觉，再带着核心问题进入课堂互动探究。'}
                    </p>
                  </div>
                  <Link
                    href={demoHref}
                    className="inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                    style={{ backgroundColor: 'var(--stage-accent)' }}
                  >
                    直接进入第 1 幕预览 →
                  </Link>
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
              <div className="flex flex-col items-center gap-4 pb-6">
                {summaryInfographSpec || summaryInfographRef || nativeInfographId ? (
                  <ClassroomMotionRoot>
                    <div className="h-[480px] w-full max-w-4xl overflow-hidden rounded-2xl border p-2" style={{ borderColor: 'var(--stage-border)' }}>
                      <NativeStageDiagram
                        diagramId={nativeInfographId}
                        diagramRef={summaryInfographRef}
                        spec={summaryInfographSpec}
                        beatIndex={0}
                      />
                    </div>
                  </ClassroomMotionRoot>
                ) : infographUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={infographUrl}
                    alt={`${manifest.courseTitle} 知识信息图`}
                    className="max-h-[480px] rounded-2xl border object-contain"
                    style={{ borderColor: 'var(--stage-border)' }}
                  />
                ) : null}
                <p className="text-base" style={{ color: 'var(--stage-ink-muted)' }}>
                  {manifest.lessonId === '1-1'
                    ? '本课完整深读讲义、符号速查与分层练习均内嵌于课堂每一幕右上角的「深读讲义」抽屉中。'
                    : '本课完整深读讲义、符号词典与 MATLAB 代码附录均内嵌于课堂每一幕右上角的「深读讲义」抽屉中。'}
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
      {teacherLauncher.dialog}
    </div>
  );
}
