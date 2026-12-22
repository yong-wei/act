import Link from 'next/link';
import { ArrowRight, BookOpen, MonitorPlay, Search, X } from 'lucide-react';

import { InteractiveLearningShell } from '@/features/interactive/interactive-learning-shell';
import { INTERACTIVE_COURSE_MODULES, type InteractiveCourseHubLesson } from '@/features/interactive/learning-catalog';
import { HANDOUT_LESSON_META, stripLessonUnitPrefix } from '@/lib/interactive-handout/volumes';

interface InteractiveCoursesPageProps {
  searchParams?: Promise<{ q?: string | string[]; module?: string | string[] }>;
}

const EXT_TOPICS = HANDOUT_LESSON_META.filter((item) => item.volumeId === 'vol-ext');

function normalizeSearchQuery(value: string | string[] | undefined) {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return firstValue?.trim() ?? '';
}

function moduleMatchesQuery(module: (typeof INTERACTIVE_COURSE_MODULES)[number], query: string) {
  if (!query) return true;
  const haystack = [module.title, module.description, module.chipLabel]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

function courseMatchesQuery(
  lesson: InteractiveCourseHubLesson,
  query: string,
  moduleMatched = false,
) {
  if (!query || moduleMatched) return true;
  const haystack = [
    lesson.title,
    lesson.description,
    lesson.unitLabel,
    lesson.courseKind,
    lesson.legacySourceLabel,
    lesson.runtimeCardMetadata.statusLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

function extMatchesQuery(item: (typeof EXT_TOPICS)[number], query: string) {
  if (!query) return true;
  return `${item.lessonId} ${item.defaultTitle} ${item.keywords.join(' ')}`.toLowerCase().includes(query);
}

export default async function InteractiveCoursesPage({ searchParams }: InteractiveCoursesPageProps) {
  const params = await searchParams;
  const searchQuery = normalizeSearchQuery(params?.q);
  const activeModule = normalizeSearchQuery(params?.module) || 'all';
  const normalizedQuery = searchQuery.toLowerCase();

  const modules = INTERACTIVE_COURSE_MODULES
    .filter((module) => activeModule === 'all' || module.id === activeModule)
    .map((module) => {
      const moduleMatched = moduleMatchesQuery(module, normalizedQuery);
      return {
        ...module,
        lessons: module.lessons.filter((lesson) => courseMatchesQuery(lesson, normalizedQuery, moduleMatched)),
      };
    })
    .filter((module) => module.lessons.length > 0 || (!normalizedQuery && activeModule === module.id));

  const extTopics =
    activeModule === 'all' || activeModule === 'module-ext'
      ? EXT_TOPICS.filter((item) => extMatchesQuery(item, normalizedQuery))
      : [];

  const totalCoreCount = INTERACTIVE_COURSE_MODULES.reduce((sum, m) => sum + m.lessons.length, 0);
  const visibleLessonCount =
    modules.reduce((sum, module) => sum + module.lessons.length, 0) + extTopics.length;

  const buildFilterHref = (modId: string) => {
    const sp = new URLSearchParams();
    if (modId !== 'all') sp.set('module', modId);
    if (searchQuery) sp.set('q', searchQuery);
    const qs = sp.toString();
    return qs ? `/interactive-learning/courses?${qs}` : '/interactive-learning/courses';
  };

  return (
    <InteractiveLearningShell
      activeHref="/interactive-learning/courses"
      title="互动课程"
      subtitle="Interactive Courses"
    >
      <section
        className="w-full px-4 py-8 sm:px-6 lg:px-8"
        data-commercial-workspace="interactive-learning"
        data-commercial-student-entry-route="/interactive-learning/courses"
        data-commercial-entry-intent="learn"
        data-interactive-atlas-workspace="course-catalog"
        data-learning-entry-map="course-module-progression"
      >
        <header
          className="mb-8 border-b border-border/60 pb-6"
          data-entry-current-context="course-catalog"
          data-entry-current-work-priority="recommended-course"
        >
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-primary">
            六大模块 {totalCoreCount} 讲核心互动课 · {EXT_TOPICS.length} 讲高阶线上专题
          </p>
          <h1 className="text-3xl font-semibold text-foreground">互动课程</h1>
          <p className="mt-2 max-w-3xl text-sm text-subtle">
            直接按 2026 新课程框架组织全部课堂单元与拓展专题；点击卡片任意位置直接进入课程，点击卡片内「互动讲义」按钮直达配套讲义。
          </p>

          <form action="/interactive-learning/courses" className="mt-5 flex flex-wrap items-center gap-3">
            {activeModule !== 'all' ? <input type="hidden" name="module" value={activeModule} /> : null}
            <label className="relative min-w-[16rem] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                aria-label="搜索互动课程"
                name="q"
                defaultValue={searchQuery}
                placeholder="搜索课程标题、单元编号、模块或关键词"
                className="h-10 w-full rounded-lg border border-border/70 bg-background pl-10 pr-10 text-sm text-foreground outline-none focus:border-primary"
              />
              {searchQuery ? (
                <Link
                  href={activeModule !== 'all' ? `/interactive-learning/courses?module=${activeModule}` : '/interactive-learning/courses'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-foreground"
                  aria-label="清除课程搜索"
                >
                  <X className="h-4 w-4" />
                </Link>
              ) : null}
            </label>
            <button type="submit" className="rounded-lg border border-border/70 px-4 py-2 text-sm text-primary hover:border-primary/60">
              搜索
            </button>
            <span className="text-sm text-subtle" aria-live="polite">
              显示 {visibleLessonCount} 个课程入口
            </span>
          </form>

          <nav aria-label="按模块筛选" className="mt-5 flex flex-wrap gap-2">
            <Link
              href={buildFilterHref('all')}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeModule === 'all'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/70 text-subtle hover:text-foreground'
              }`}
            >
              全部模块 ({totalCoreCount + EXT_TOPICS.length})
            </Link>
            {INTERACTIVE_COURSE_MODULES.map((mod) => (
              <Link
                key={mod.id}
                href={buildFilterHref(mod.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeModule === mod.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/70 text-subtle hover:text-foreground'
                }`}
              >
                {mod.title} ({mod.lessons.length})
              </Link>
            ))}
            <Link
              href={buildFilterHref('module-ext')}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeModule === 'module-ext'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border/70 text-subtle hover:text-foreground'
              }`}
            >
              高阶拓展 ({EXT_TOPICS.length})
            </Link>
          </nav>
        </header>

        <div className="space-y-8">
          {visibleLessonCount === 0 ? (
            <section className="rounded-lg border border-border/70 p-8 text-center text-subtle">
              没有匹配“{searchQuery}”的互动课程。请清除搜索或换用模块编号、课程标题检索。
            </section>
          ) : null}

          {modules.map((module) => (
            <section key={module.id} className="border-b border-border/60 pb-7" data-course-progression-section={module.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">{module.title}</h2>
                  <p className="mt-1 text-sm text-subtle">{module.description}</p>
                </div>
                <span className="rounded-full border border-border/70 px-3 py-1 text-xs text-primary">{module.chipLabel}</span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {module.lessons.map((lesson) => {
                  const handoutMeta = HANDOUT_LESSON_META.find((m) => lesson.href.includes(m.routeSegment));
                  return (
                    <article
                      key={lesson.id}
                      className="surface-card-soft group relative flex cursor-pointer flex-col justify-between rounded-lg p-5 transition hover:border-primary/40"
                      data-course-entry-card={lesson.id}
                      data-course-entry-action="launch"
                      data-course-runtime-status={lesson.runtimeCardMetadata.statusLabel}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">单元 {lesson.unitLabel}</span>
                            <span
                              className={
                                lesson.courseKind === '实践课'
                                  ? 'rounded-full bg-emerald-500/15 px-2 py-1 font-medium text-emerald-700 dark:text-emerald-400'
                                  : 'rounded-full bg-muted px-2 py-1 text-subtle'
                              }
                            >
                              {lesson.courseKind}
                            </span>
                          </div>
                          <span className="text-xs text-subtle">{lesson.runtimeCardMetadata.durationLabel}</span>
                        </div>

                        <h3 className="mt-4 text-lg font-semibold text-foreground">{lesson.title}</h3>
                        <p className="mt-2 text-sm text-subtle">{lesson.description}</p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
                        <Link
                          href={lesson.href}
                          className="inline-flex items-center text-xs font-semibold text-primary after:absolute after:inset-0 after:z-10 after:content-['']"
                        >
                          进入课程
                          <ArrowRight className="ml-1 h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        {handoutMeta && (
                          <Link
                            href={`/interactive-learning/handouts/${handoutMeta.lessonId}`}
                            className="relative z-20 inline-flex items-center gap-1 rounded-full border border-border/70 px-2.5 py-1 text-[11px] font-medium text-subtle transition hover:border-primary/50 hover:text-primary"
                          >
                            <BookOpen className="h-3 w-3" />
                            互动讲义
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          {extTopics.length > 0 && (
            <section className="pb-7" data-course-progression-section="module-ext">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">高阶拓展 · 数学证明与高阶专题</h2>
                  <p className="mt-1 text-sm text-subtle">
                    纯线上微课伴学与深度互动专题，点击卡片直达微课与讲义伴学视图。
                  </p>
                </div>
                <span className="rounded-full border border-border/70 px-3 py-1 text-xs text-primary">
                  {extTopics.length} 讲线上专题
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {extTopics.map((topic) => (
                  <article
                    key={topic.lessonId}
                    className="surface-card-soft group relative flex cursor-pointer flex-col justify-between rounded-lg p-5 transition hover:border-primary/40"
                    data-course-entry-card={topic.routeSegment}
                    data-course-entry-action="launch-ext"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">{topic.lessonId}</span>
                          <span className="rounded-full bg-muted px-2 py-1 text-subtle">高阶拓展</span>
                        </div>
                        <span className="text-xs text-subtle">线上微课</span>
                      </div>

                      <h3 className="mt-4 text-lg font-semibold text-foreground">
                        {stripLessonUnitPrefix(topic.defaultTitle, topic.lessonId)}
                      </h3>
                      <p className="mt-2 text-xs text-subtle">
                        关键词：{topic.keywords.slice(0, 5).join(' · ')}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
                      <Link
                        href={`/interactive-learning/handouts/${topic.lessonId}?companion=video`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary after:absolute after:inset-0 after:z-10 after:content-['']"
                      >
                        <MonitorPlay className="h-3.5 w-3.5" />
                        微课伴学
                        <ArrowRight className="ml-0.5 h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <Link
                        href={`/interactive-learning/handouts/${topic.lessonId}`}
                        className="relative z-20 inline-flex items-center gap-1 rounded-full border border-border/70 px-2.5 py-1 text-[11px] font-medium text-subtle transition hover:border-primary/50 hover:text-primary"
                      >
                        <BookOpen className="h-3 w-3" />
                        互动讲义
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </InteractiveLearningShell>
  );
}
