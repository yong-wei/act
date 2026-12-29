'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';

import { InteractiveLearningShell } from '@/features/interactive/interactive-learning-shell';
import { useResourceInteractionTracking } from '@/features/interactive/hooks/useResourceInteractionTracking';
import type { InteractiveResource } from '@/features/interactive/learning-catalog';
import {
  ODYSSEY_HERO_ART_SRC,
  ODYSSEY_HERO_LIGHT_ART_SRC,
} from '@/features/control-odyssey/ui/odyssey-art-manifest';
import { cn } from '@/lib/utils';

const TOOL_ENTRIES = [
  {
    key: 'control-map',
    title: '控制理论地图',
    description: '按知识区域查看概念、关系与核心公式，搜索后可定位到对应概念。',
    href: '/interactive-learning/control-map',
    tag: '知识地图',
  },
  {
    key: 'pid-simulator',
    title: 'PID 控制仿真器',
    description: '选择对象并调整参数，立即查看阶跃响应、超调量和稳态误差。',
    href: '/interactive-learning/pid-simulator',
    tag: '参数调参',
  },
] as const;

const CONTROL_ODYSSEY_HREF = '/interactive-learning/control-odyssey?source=cross-domain-exploration';

function isControlOdysseyResource(resource: InteractiveResource): boolean {
  if (resource.registryId === 'control-odyssey-v1') return true;
  const label = `${resource.displayName ?? ''} ${resource.title ?? ''}`.toLowerCase();
  return label.includes('control odyssey') || label.includes('控制奥德赛');
}

export default function CrossDomainExplorationPage() {
  const [resources, setResources] = useState<InteractiveResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const tracker = useResourceInteractionTracking({
    resourceKey: 'cross-domain:catalog',
    surface: 'cross_domain',
    pageType: 'resource',
    targetType: 'cross_domain_catalog',
    targetId: 'cross-domain-catalog',
    targetLabel: '跨域探索',
    provider: 'cross-domain-exploration-page',
  });

  useEffect(() => {
    tracker.trackResourceView();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/resources');
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as InteractiveResource[];
        setResources(
          data
            .filter((resource) => resource.category === 'FUN_EXPLORATION')
            .sort((a, b) => a.displayOrder - b.displayOrder)
        );
      } catch (error) {
        console.error('Failed to load cross-domain resources', error);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  const odysseyResource = useMemo(
    () => resources.find(isControlOdysseyResource) ?? null,
    [resources],
  );

  const entries = useMemo(() => {
    return resources
      .filter((resource) => !isControlOdysseyResource(resource))
      .map((resource) => ({
        key: resource.id,
        title: resource.displayName || resource.title,
        description: resource.description || '跨域探索互动组件',
        href: `/interactive-learning/resources/${resource.id}?source=cross-domain-exploration`,
        tag: '趣味探索',
      }));
  }, [resources]);

  const totalSecondaryCards = TOOL_ENTRIES.length + entries.length;
  const adaptiveGridClass =
    totalSecondaryCards <= 1
      ? 'grid-cols-1'
      : totalSecondaryCards === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : totalSecondaryCards === 4
          ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <InteractiveLearningShell
      activeHref="/interactive-learning/cross-domain-exploration"
      title="跨域探索"
      subtitle="Cross-Domain Exploration"
    >
      <section
        className="w-full px-4 py-6 sm:px-6 lg:px-8"
        data-commercial-workspace="interactive-learning"
        data-commercial-student-entry-route="/interactive-learning/cross-domain-exploration"
        data-commercial-entry-intent="learn"
        data-interactive-atlas-workspace="cross-domain-exploration"
        data-learning-entry-map="cross-domain-exploration"
      >
        <header className="mb-6 border-b border-border/60 pb-5">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">跨域探索</h1>
          <p className="mt-2 text-sm text-subtle">
            聚焦跨表征联动与工程控制实践：可直达全屏沉浸式「控制奥德赛」，或使用下方的控制理论地图、PID 仿真器与趣味探索组件。
          </p>
        </header>

        {/* Featured Full-Width Hero Entry: 控制奥德赛 (Light & Dark Adaptive, Direct Fullscreen Route) */}
        <Link
          href={CONTROL_ODYSSEY_HREF}
          onClick={() => {
            tracker.trackExternalModuleOpen({
              resourceKey: `cross-domain:${odysseyResource?.id ?? 'control-odyssey'}`,
              targetType: 'external_module',
              targetId: odysseyResource?.id ?? 'control-odyssey',
              targetLabel: '控制奥德赛',
              openMode: 'route',
            });
          }}
          className="group relative mb-6 block w-full overflow-hidden rounded-3xl border border-sky-200/90 bg-sky-50 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-xl dark:border-cyan-500/30 dark:bg-slate-950"
          data-featured-cross-domain-entry="control-odyssey"
        >
          {/* Daylight Ocean Key Art (Light Mode) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ODYSSEY_HERO_LIGHT_ART_SRC}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95 transition-transform duration-500 group-hover:scale-[1.02] dark:hidden"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/95 via-sky-50/85 to-sky-100/15 dark:hidden" />

          {/* Abyssal Ocean Key Art (Dark Mode) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ODYSSEY_HERO_ART_SRC}
            alt=""
            className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-right opacity-85 transition-transform duration-500 group-hover:scale-[1.02] dark:block"
          />
          <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/15 dark:block" />

          <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:px-10 lg:py-9">
            <div className="max-w-2xl space-y-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/80 bg-white/85 px-3 py-1 text-sky-800 shadow-sm backdrop-blur-sm dark:border-cyan-400/35 dark:bg-cyan-500/15 dark:text-cyan-200">
                  <Compass className="h-3.5 w-3.5" />
                  深海载人潜航控制实验
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  核心主推 · 全屏闯关
                </span>
              </div>

              <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-4xl dark:text-white">
                控制奥德赛
              </h2>

              <p className="text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-200/90">
                驾驶国产深海载人潜航器穿越五大海域十五航段，亲历一阶惯性、水声纯延时、暗流扰动与非最小相位挑战；在闭环控制器整定与硬件强化中，一路从素壳试验艇进化为全海深“奋斗者号”荣耀旗舰。
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                <span className="rounded-lg border border-slate-200/90 bg-white/75 px-2.5 py-1 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/60">
                  五大海域全景海图
                </span>
                <span className="rounded-lg border border-slate-200/90 bg-white/75 px-2.5 py-1 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/60">
                  PID / Lead-Lag / VFB / 史密斯预估
                </span>
                <span className="rounded-lg border border-slate-200/90 bg-white/75 px-2.5 py-1 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/60">
                  五阶艇体进化与全息残影竞速
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center lg:self-end">
              <span className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 via-cyan-600 to-emerald-600 px-7 text-sm font-bold text-[#ffffff] shadow-lg shadow-sky-600/20 transition group-hover:brightness-110 dark:from-emerald-400 dark:via-cyan-400 dark:to-sky-400 dark:text-[#020617] dark:shadow-cyan-500/25">
                进入控制奥德赛
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </div>
        </Link>

        {/* Adaptive Full-Width Grid for Tools & Additional Exploration Modules */}
        <section
          className={cn('grid w-full gap-4', adaptiveGridClass)}
          data-cross-domain-tools=""
        >
          {TOOL_ENTRIES.map((entry) => (
            <Link
              key={entry.key}
              href={entry.href}
              className="surface-card group flex flex-col justify-between rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full border border-border bg-muted px-3 py-1 font-medium text-subtle">
                    {entry.tag}
                  </span>
                  <Layers className="h-4 w-4 text-muted-foreground/60 transition group-hover:text-primary" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-foreground">{entry.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-subtle">{entry.description}</p>
              </div>
              <div className="mt-5 inline-flex items-center text-xs font-semibold text-primary">
                打开工具
                <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}

          {isLoading ? (
            <div className="surface-card flex min-h-[176px] items-center justify-center rounded-2xl border-dashed px-6 py-10 text-center text-sm text-subtle">
              正在加载更多跨域探索组件...
            </div>
          ) : (
            entries.map((entry) => (
              <Link
                key={entry.key}
                href={entry.href}
                onClick={() => {
                  tracker.trackExternalModuleOpen({
                    resourceKey: `cross-domain:${entry.key}`,
                    targetType: 'external_module',
                    targetId: entry.key,
                    targetLabel: entry.title,
                    openMode: 'route',
                  });
                }}
                className="surface-card group flex flex-col justify-between rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full border border-border bg-muted px-3 py-1 font-medium text-subtle">
                      {entry.tag}
                    </span>
                    <Sparkles className="h-4 w-4 text-primary/70 transition group-hover:text-primary" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-foreground">{entry.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-subtle">{entry.description}</p>
                </div>
                <div className="mt-5 inline-flex items-center text-xs font-semibold text-primary">
                  打开组件
                  <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))
          )}
        </section>
      </section>
    </InteractiveLearningShell>
  );
}
