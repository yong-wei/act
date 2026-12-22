'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FlaskConical,
  MonitorPlay,
  Search,
  Sparkles,
} from 'lucide-react';

import type { InteractiveHandoutBookIndex } from '@/lib/interactive-handout/types';
import { stripLessonUnitPrefix } from '@/lib/interactive-handout/volumes';
import { isPureOnlineExtLesson } from '../shared/lesson-multimodal-catalog';
import { PlainMathMarkdownText } from './handout-inline-renderer';
import { HandoutSearchModal } from './handout-search-modal';
import { readLocalRecentHandout, type HandoutProgressSnapshot } from './handout-telemetry';

export interface HandoutBookHubProps {
  bookIndex: InteractiveHandoutBookIndex;
}

export function HandoutBookHub({ bookIndex }: HandoutBookHubProps) {
  const { status: sessionStatus, data: sessionData } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated' && Boolean(sessionData?.user);

  const [searchOpen, setSearchOpen] = useState(false);
  const [inlineQuery, setInlineQuery] = useState('');
  const [activeVolume, setActiveVolume] = useState<string>('all');
  const [progressByLesson, setProgressByLesson] = useState<Record<string, number>>({});
  const [recentRead, setRecentRead] = useState<{
    lessonId: string;
    lastSectionAnchor: string | null;
    completionPercent: number;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const localRecent = readLocalRecentHandout();
    if (localRecent) setRecentRead(localRecent);

    if (!isAuthenticated) return;
    fetch('/api/handout-progress?scope=book')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: HandoutProgressSnapshot[]; latest?: HandoutProgressSnapshot | null } | null) => {
        if (!data?.items) return;
        const map: Record<string, number> = {};
        for (const item of data.items) {
          map[item.lessonId] = item.completionPercent;
        }
        setProgressByLesson(map);
        if (data.latest) {
          setRecentRead({
            lessonId: data.latest.lessonId,
            lastSectionAnchor: data.latest.lastSectionAnchor,
            completionPercent: data.latest.completionPercent,
          });
        }
      })
      .catch(() => undefined);
  }, [isAuthenticated]);

  const recentLessonMeta = useMemo(() => {
    if (recentRead) {
      return bookIndex.lessons.find((l) => l.lessonId === recentRead.lessonId) ?? null;
    }
    return bookIndex.lessons.find((l) => l.edition === 'interactive') ?? bookIndex.lessons[0] ?? null;
  }, [bookIndex.lessons, recentRead]);

  const filteredVolumes = useMemo(() => {
    const q = inlineQuery.trim().toLowerCase();
    return bookIndex.volumes
      .filter((v) => activeVolume === 'all' || v.volumeId === activeVolume)
      .map((vol) => {
        const lessons = vol.lessonIds
          .map((id) => bookIndex.lessons.find((l) => l.lessonId === id))
          .filter((l): l is NonNullable<typeof l> => Boolean(l))
          .filter((l) => {
            if (!q) return true;
            const hay = `${l.lessonId} ${l.title} ${l.summary} ${l.keywords.join(' ')} ${l.sections.map((s) => s.title).join(' ')}`.toLowerCase();
            return hay.includes(q);
          });
        return { ...vol, items: lessons };
      })
      .filter((v) => v.items.length > 0);
  }, [activeVolume, bookIndex.lessons, bookIndex.volumes, inlineQuery]);

  return (
    <div data-testid="handout-book-hub" className="w-full px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 border-b border-border/60 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-primary">
              六卷三十八讲 · 一源双投影交互教材
            </p>
            <h1 className="text-3xl font-bold text-foreground">自动控制原理互动讲义</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-subtle">
              覆盖 32 讲核心互动课与 6 讲高阶纯线上专题，支持沉浸式全屏精读、双人伴读播客、图解微课与实时仿真实验台。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            data-testid="hub-open-global-search-btn"
            className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-background px-4 py-2.5 text-sm font-medium text-foreground shadow-sm transition hover:border-primary/50"
          >
            <Search className="h-4 w-4 text-primary" />
            <span>全书关键词精准检索</span>
            <kbd className="rounded border border-border px-1.5 py-0.5 text-xs text-subtle">⌘K</kbd>
          </button>
        </div>

        {/* Continue reading spotlight + filter bar */}
        {recentLessonMeta && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
            <Link
              href={`/interactive-learning/handouts/${recentLessonMeta.lessonId}${recentRead?.lastSectionAnchor ? `#${recentRead.lastSectionAnchor}` : ''}`}
              className="surface-card group flex flex-col justify-between gap-3 p-5 transition hover:border-primary/40"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    <BookOpen className="h-3.5 w-3.5" />
                    {recentRead ? '继续上次阅读' : '全互动精装推荐试读'}
                  </span>
                  <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    单元 {recentLessonMeta.lessonId}
                  </span>
                </div>
                {recentLessonMeta.edition === 'interactive' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-3 w-3" />
                    全互动精装标杆
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {stripLessonUnitPrefix(recentLessonMeta.title, recentLessonMeta.lessonId)}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-sm text-subtle">
                  <PlainMathMarkdownText text={recentLessonMeta.summary} />
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-subtle">
                <span>
                  {recentLessonMeta.volumeTitle} · 约 {recentLessonMeta.estimatedMinutes} 分钟
                </span>
                <span className="inline-flex items-center font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                  打开全屏电子书 <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <div className="surface-card-soft flex flex-col justify-between gap-3 p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-primary">全书目录速筛</div>
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                <input
                  value={inlineQuery}
                  onChange={(e) => setInlineQuery(e.target.value)}
                  placeholder="过滤章节标题或关键词…"
                  className="h-10 w-full rounded-lg border border-border/70 bg-background pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </label>
              <div className="text-xs text-subtle">
                共 {bookIndex.totalLessons} 讲（{bookIndex.interactiveCount} 讲全互动精装 ·{' '}
                {bookIndex.compatCount} 讲兼容电子书可读）
              </div>
            </div>
          </div>
        )}

        {/* Volume pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveVolume('all')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              activeVolume === 'all'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border/70 text-subtle hover:text-foreground'
            }`}
          >
            全部卷册 ({bookIndex.totalLessons})
          </button>
          {bookIndex.volumes.map((v) => (
            <button
              key={v.volumeId}
              type="button"
              onClick={() => setActiveVolume(v.volumeId)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeVolume === v.volumeId
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/70 text-subtle hover:text-foreground'
              }`}
            >
              {v.volumeNumber} · {v.title} ({v.lessonIds.length})
            </button>
          ))}
        </div>
      </header>

      {/* Five Volumes Cards */}
      <div className="space-y-10">
        {filteredVolumes.map((vol) => (
          <section key={vol.volumeId} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {vol.volumeNumber} · {vol.title}
                  <span className="ml-2 text-sm font-normal text-subtle">{vol.subtitle}</span>
                </h2>
                <p className="mt-1 text-xs text-subtle">{vol.description}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {vol.items.map((lesson) => {
                const pct = progressByLesson[lesson.lessonId] ?? 0;
                return (
                  <article
                    key={lesson.lessonId}
                    data-testid={`handout-card-${lesson.lessonId}`}
                    className="surface-card group relative flex cursor-pointer flex-col justify-between gap-4 p-5 transition hover:border-primary/40"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 font-bold text-primary">
                          单元 {lesson.lessonId}
                        </span>
                        {lesson.edition === 'interactive' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <Sparkles className="h-3 w-3" />
                            全互动精装
                          </span>
                        ) : (
                          <span className="text-[11px] text-subtle">兼容版 · 精装升级中</span>
                        )}
                      </div>

                      <h3 className="text-base font-bold leading-snug text-foreground">
                        {stripLessonUnitPrefix(lesson.title, lesson.lessonId)}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-5 text-subtle">
                        <PlainMathMarkdownText text={lesson.summary} />
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          约 {lesson.estimatedMinutes} 分钟
                        </span>
                        {lesson.stats.labCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <FlaskConical className="h-3 w-3" />
                            {lesson.stats.labCount} 个实时实验
                          </span>
                        )}
                        {pct > 0 && <span className="ml-auto font-semibold text-primary">已读 {pct}%</span>}
                      </div>

                      <div className="flex items-center gap-2 border-t border-border/60 pt-3">
                        <Link
                          href={`/interactive-learning/handouts/${lesson.lessonId}`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition after:absolute after:inset-0 after:z-10 after:content-[''] hover:opacity-90"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          全屏精读
                        </Link>
                        {isPureOnlineExtLesson(lesson.lessonId) ? (
                          <Link
                            href={`/interactive-learning/handouts/${lesson.lessonId}?companion=video`}
                            className="relative z-20 inline-flex items-center justify-center gap-1 rounded-xl border border-border/70 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50"
                          >
                            <MonitorPlay className="h-3.5 w-3.5" />
                            微课伴学
                          </Link>
                        ) : (
                          <Link
                            href={`/interactive-learning/courses/${lesson.routeSegment}`}
                            className="relative z-20 inline-flex items-center justify-center gap-1 rounded-xl border border-border/70 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50"
                          >
                            <MonitorPlay className="h-3.5 w-3.5" />
                            互动课堂
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <HandoutSearchModal
        bookIndex={bookIndex}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  );
}
