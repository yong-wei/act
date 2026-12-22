'use client';

import { useState } from 'react';
import {
  Anchor,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Ship,
  Sparkles,
  Target,
} from 'lucide-react';

import type {
  EntryMode,
  PathArchetype,
  PbgVesselTrack,
  PbgVolumeMeta,
  VesselKey,
} from '../types';

export interface LaunchpadCatalog {
  coreVessels: PbgVesselTrack[];
  extendedVessels: PbgVesselTrack[];
  volumes: PbgVolumeMeta[];
}

export interface SignalSummaryView {
  coldStartStage: string;
  totalEvidenceCount: number;
  weakPreview: Array<{ id: string; title: string; reasons: string[] }>;
  strongCount: number;
}

interface LaunchpadPanelProps {
  catalog: LaunchpadCatalog;
  signalSummary: SignalSummaryView;
  isSandbox: boolean;
  creating: boolean;
  onCreatePath: (input: {
    entryMode: EntryMode;
    vesselKey?: VesselKey;
    volumeId?: string;
    customGoalText?: string;
    archetype?: PathArchetype;
  }) => void;
}

const SAMPLE_GOALS = [
  '我想通过 055 驱逐舰实验把 PD 超前与抗饱和搞懂',
  '帮我围绕卷三频域稳定裕度与 Nyquist 判据做一次系统巩固',
  '爱达·魔都号减摇舒适性与多目标权衡',
];

export function LaunchpadPanel({
  catalog,
  signalSummary,
  isSandbox,
  creating,
  onCreatePath,
}: LaunchpadPanelProps) {
  const [showExtendedVessels, setShowExtendedVessels] = useState(false);
  const [customGoal, setCustomGoal] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customGoal.trim();
    if (!trimmed || creating) return;
    onCreatePath({ entryMode: 'custom-intent', customGoalText: trimmed });
  };

  return (
    <div className="space-y-6" data-learning-path-launchpad="true">
      {isSandbox ? (
        <div
          className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
          data-learning-path-sandbox-banner="true"
        >
          当前为个人体验沙盒模式：你创建的测试路线仅自己可见，不会写入任何学生档案。若需查看学生真实学习进度，请前往教师工作台或管理后台。
        </div>
      ) : null}

      {/* Section 1: 以船带学（首屏 4 核心船 + 可折叠 3 拓展船） */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-primary">
              <Ship className="h-3.5 w-3.5" />
              一学期主线 · 以船带学
            </p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">
              选一艘船直接开航——点选即刻出路，边做实船边补理论
            </h2>
          </div>
          <span className="text-xs text-platform-fg-secondary">
            每艘船含 20 步真实控制实验，可按阶段穿插讲义与自测
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {catalog.coreVessels.map((vessel) => (
            <button
              key={vessel.vesselKey}
              type="button"
              disabled={creating}
              data-testid={`vessel-card-${vessel.vesselKey}`}
              onClick={() =>
                onCreatePath({
                  entryMode: 'vessel',
                  vesselKey: vessel.vesselKey,
                  archetype: 'pbl-engineering',
                })
              }
              className="group flex flex-col justify-between rounded-xl border border-platform-border bg-platform-surface p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/60 disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    一学期主线船
                  </span>
                  <span className="text-[11px] text-platform-fg-muted">20 步实验</span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-foreground">
                  {vessel.shortTitle}
                </h3>
                <p className="mt-1 text-xs leading-5 text-platform-fg-secondary">
                  {vessel.subtitle}
                </p>
                <ul className="mt-3 space-y-1">
                  {vessel.highlights.map((item) => (
                    <li key={item} className="text-[11px] text-platform-fg-muted">
                      · {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 inline-flex items-center text-xs font-medium text-primary">
                一键开启路线
                <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-platform-border/80 bg-platform-canvas-muted">
          <button
            type="button"
            onClick={() => setShowExtendedVessels((v) => !v)}
            data-testid="toggle-extended-vessels"
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-platform-fg-secondary hover:text-foreground"
          >
            <span className="inline-flex items-center gap-2">
              <Compass className="h-3.5 w-3.5 text-primary" />
              高阶 / 拓展探索（3 艘特种海工与极地舰船：多通道解耦、冰区非线性、多工况切换）
            </span>
            {showExtendedVessels ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showExtendedVessels ? (
            <div className="grid gap-3 border-t border-platform-border/60 p-4 md:grid-cols-3">
              {catalog.extendedVessels.map((vessel) => (
                <button
                  key={vessel.vesselKey}
                  type="button"
                  disabled={creating}
                  data-testid={`vessel-card-${vessel.vesselKey}`}
                  onClick={() =>
                    onCreatePath({
                      entryMode: 'vessel',
                      vesselKey: vessel.vesselKey,
                      archetype: 'pbl-engineering',
                    })
                  }
                  className="flex flex-col justify-between rounded-lg border border-platform-border bg-platform-surface p-3.5 text-left transition hover:border-primary/50"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded bg-violet-500/15 px-2 py-0.5 text-violet-300">
                        高阶拓展 · 20 步
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-foreground">
                      {vessel.shortTitle}
                    </h4>
                    <p className="mt-1 text-xs leading-5 text-platform-fg-secondary">
                      {vessel.subtitle}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center text-xs font-medium text-primary">
                    开启拓展路线
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Section 2: 跟着卷册学 + 薄弱项自动突破 */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-platform-border bg-platform-surface p-4 lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <BookOpen className="h-3.5 w-3.5" />
            跟着卷册学（六卷及拓展 38 讲全交互讲义 + 同步实船验证）
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.volumes.map((vol) => (
              <button
                key={vol.id}
                type="button"
                disabled={creating}
                data-testid={`volume-card-${vol.id}`}
                onClick={() =>
                  onCreatePath({
                    entryMode: 'course-volume',
                    volumeId: vol.id,
                    archetype: 'systematic-mastery',
                  })
                }
                className="flex flex-col justify-between rounded-lg border border-platform-border bg-platform-canvas-muted p-3 text-left transition hover:border-primary/50"
              >
                <div>
                  <div className="text-xs font-semibold text-foreground">{vol.title}</div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-platform-fg-secondary">
                    {vol.subtitle}
                  </p>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-primary">
                  <span>{vol.lessonIds.length} 讲联动路线</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-platform-border bg-platform-surface p-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-primary">
              <Target className="h-3.5 w-3.5" />
              薄弱项智能突破
            </div>
            <h3 className="mt-2 text-base font-semibold text-foreground">
              自动汇总短板，直接靶向开练
            </h3>
            <p className="mt-1 text-xs leading-5 text-platform-fg-secondary">
              {signalSummary.totalEvidenceCount > 0
                ? `已安静汇聚你的 ${signalSummary.totalEvidenceCount} 条讲义阅读、自测与仿真记录，为你优先排序最值得补强的环节：`
                : '暂未积累足够练习记录？没关系，点下面一键启动「核心重点速通诊断路线」，边练边识别个人短板。'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {signalSummary.weakPreview.slice(0, 4).map((w) => (
                <span
                  key={w.id}
                  className="rounded-md border border-platform-border bg-platform-canvas-muted px-2 py-1 text-[11px] text-platform-fg-secondary"
                >
                  {w.title}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={creating}
            data-testid="weakness-breakthrough-btn"
            onClick={() =>
              onCreatePath({
                entryMode: 'weakness',
                archetype: 'diagnostic-sprint',
              })
            }
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            <Anchor className="h-3.5 w-3.5" />
            生成薄弱项突破路线
          </button>
        </div>
      </section>

      {/* Section 3: 一句话定制学习目标 */}
      <section className="rounded-xl border border-platform-border bg-platform-surface p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          一句话定制你的专属路线
        </div>
        <form onSubmit={handleCustomSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customGoal}
            onChange={(e) => setCustomGoal(e.target.value)}
            placeholder="例如：想通过 055 驱逐舰仿真把频域相位裕度和抗饱和彻底掌握"
            data-testid="custom-goal-input"
            className="h-10 flex-1 rounded-lg border border-platform-border bg-platform-canvas-muted px-3 text-sm text-foreground placeholder:text-platform-fg-muted focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={creating || customGoal.trim().length < 2}
            data-testid="custom-goal-submit"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-primary/50 bg-primary/15 px-5 text-xs font-medium text-primary transition hover:bg-primary/25 disabled:opacity-50"
          >
            立即编排路线
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SAMPLE_GOALS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setCustomGoal(sample)}
              className="rounded-full border border-platform-border bg-platform-canvas-muted px-2.5 py-1 text-[11px] text-platform-fg-secondary hover:border-primary/40 hover:text-foreground"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
