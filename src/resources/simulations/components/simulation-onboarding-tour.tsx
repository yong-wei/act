'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTeachingAnnotations } from '../scene/annotations';

export const ONBOARDING_STORAGE_KEY = 'act-simulation-onboarding-v1:done';

export interface OnboardingStepDef {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly selectors: readonly string[];
  readonly placement: 'bottom-left' | 'bottom-right' | 'top-center' | 'below-center';
}

const ONBOARDING_STEPS: readonly OnboardingStepDef[] = [
  {
    id: 'left-panel',
    title: '左侧面板 · 实验状态',
    body: '查看 20 个递进教学步骤、三层信号流、关键运行读数与实时曲线；切换步骤或运行后实时同步当前状态。',
    selectors: ['[data-sim-ui] [data-simulation-local-panel="left"]', '[data-sim-ui] [data-simulation-panel-restore-handle="left"]'],
    placement: 'bottom-left',
  },
  {
    id: 'mission-tracker',
    title: '顶部进度栏 · 当前任务',
    body: '展示当前步骤序号、全程进度刻度，并提供「高光导览」与「证据监控」快捷入口。',
    selectors: ['[data-sim-ui] [data-simulation-mission-tracker]'],
    placement: 'below-center',
  },
  {
    id: 'right-panel',
    title: '右侧面板 · 控制与探究',
    body: '在此填写本步预测、调整控制参数与海况配置，并点击运行；运行中突发典型故障或达成考核目标时，画面会自动串联展示相关物理机理。',
    selectors: ['[data-sim-ui] [data-simulation-local-panel="right"]', '[data-sim-ui] [data-simulation-panel-restore-handle="right"]'],
    placement: 'bottom-right',
  },
  {
    id: 'bottom-bar',
    title: '下方控制栏 · 视角特写与透视工具',
    body: '支持「跟船 / 环绕 / 战术 / 顶视 / 特写 / 自由」机位切换（「特写」会自动匹配当前步骤核心部件），在「标注」内可一键开关水面透视、船壳半剖、力学矢量、科普运镜与界面功能引导。',
    selectors: ['[data-sim-ui] [data-simulation-local-bottom-tool-strip="camera-controls"]'],
    placement: 'top-center',
  },
];

export function shouldShowOnboardingTour(args: {
  readonly storageValue?: string | null;
  readonly search?: string;
  readonly forceReplay?: boolean;
}): boolean {
  if (args.forceReplay) return true;
  if (args.search) {
    const query = args.search.startsWith('?') ? args.search : `?${args.search}`;
    const params = new URLSearchParams(query);
    const param = params.get('onboarding');
    if (param === '0') return false;
    if (param === '1') return true;
  }
  return args.storageValue !== '1';
}

interface SpotlightRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function measureSpotlightRect(selectors: readonly string[]): SpotlightRect | null {
  if (typeof document === 'undefined') return null;
  const pad = 6;
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const left = Math.max(8, rect.left - pad);
      const top = Math.max(8, rect.top - pad);
      const right = Math.min(window.innerWidth - 8, rect.right + pad);
      const bottom = Math.min(window.innerHeight - 8, rect.bottom + pad);
      return {
        left,
        top,
        width: Math.max(48, right - left),
        height: Math.max(36, bottom - top),
      };
    }
  }
  return null;
}

/**
 * 首次进入仿真全局功能引导蒙版（电影级开场回归跟船视角后展示）：
 * 使用 SVG 聚光灯镂空按单一语义区域分步高亮，不影响外部既有面板结构。
 */
export function SimulationOnboardingTour({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState<readonly OnboardingStepDef[]>(ONBOARDING_STEPS);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });
  const maskId = useId();

  useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  const activeStep = visibleSteps[stepIndex] ?? visibleSteps[0] ?? ONBOARDING_STEPS[0];

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const update = () => {
      const available = ONBOARDING_STEPS.filter((step) => measureSpotlightRect(step.selectors) !== null);
      const nextVisible = available.length > 0 ? available : ONBOARDING_STEPS;
      setVisibleSteps(nextVisible);
      const clampedIdx = Math.min(stepIndex, nextVisible.length - 1);
      if (clampedIdx !== stepIndex) setStepIndex(clampedIdx);
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setSpotlight(measureSpotlightRect(nextVisible[clampedIdx].selectors));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [open, stepIndex]);

  if (!open) return null;

  const finishTour = () => {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    } catch {
      // 忽略隐私模式 localStorage 限制
    }
    onClose();
  };

  const cardWidth = Math.min(340, viewport.width - 32);
  let cardLeft = Math.round((viewport.width - cardWidth) / 2);
  let cardTop = Math.round(viewport.height * 0.38);

  if (spotlight) {
    if (activeStep.placement === 'bottom-left') {
      cardLeft = Math.min(viewport.width - cardWidth - 16, Math.max(16, spotlight.left + spotlight.width + 16));
      if (cardLeft + cardWidth > viewport.width - 16 || spotlight.width > viewport.width * 0.45) {
        cardLeft = 20;
        cardTop = Math.min(viewport.height - 220, spotlight.top + spotlight.height + 16);
      } else {
        cardTop = Math.max(72, Math.min(viewport.height - 230, spotlight.top + 12));
      }
    } else if (activeStep.placement === 'bottom-right') {
      const candidateLeft = spotlight.left - cardWidth - 16;
      if (candidateLeft >= 16) {
        cardLeft = candidateLeft;
        cardTop = Math.max(72, Math.min(viewport.height - 230, spotlight.top + 12));
      } else {
        cardLeft = Math.max(16, viewport.width - cardWidth - 20);
        cardTop = Math.min(viewport.height - 220, spotlight.top + spotlight.height + 16);
      }
    } else if (activeStep.placement === 'below-center') {
      cardLeft = Math.max(16, Math.min(viewport.width - cardWidth - 16, spotlight.left + spotlight.width / 2 - cardWidth / 2));
      cardTop = Math.min(viewport.height - 220, spotlight.top + spotlight.height + 16);
    } else {
      cardLeft = Math.max(16, Math.min(viewport.width - cardWidth - 16, spotlight.left + spotlight.width / 2 - cardWidth / 2));
      cardTop = Math.max(64, spotlight.top - 210);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="仿真界面功能引导"
      data-simulation-onboarding-tour="true"
    >
      <svg className="pointer-events-auto h-full w-full" width={viewport.width} height={viewport.height}>
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.width} height={viewport.height} fill="white" />
            {spotlight ? (
              <rect
                x={spotlight.left}
                y={spotlight.top}
                width={spotlight.width}
                height={spotlight.height}
                rx="14"
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.width}
          height={viewport.height}
          fill="rgba(2, 6, 23, 0.72)"
          mask={`url(#${maskId})`}
        />
        {spotlight ? (
          <rect
            x={spotlight.left}
            y={spotlight.top}
            width={spotlight.width}
            height={spotlight.height}
            rx="14"
            fill="none"
            stroke="rgba(56, 189, 248, 0.9)"
            strokeWidth="2"
          />
        ) : null}
      </svg>

      <div
        className="fixed rounded-2xl border border-platform-border-strong bg-platform-surface-overlay/95 p-4 text-platform-fg-primary shadow-2xl backdrop-blur-md"
        style={{ left: cardLeft, top: cardTop, width: cardWidth }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-platform-action-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              界面导览 {stepIndex + 1}/{ONBOARDING_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            aria-label="跳过引导"
            onClick={finishTour}
            className="rounded-md p-1 text-platform-fg-muted hover:bg-platform-action-hover hover:text-platform-fg-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-2 text-sm font-semibold text-platform-fg-primary">{activeStep.title}</h3>
        <p className="mt-1.5 text-xs leading-5 text-platform-fg-secondary">{activeStep.body}</p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finishTour}
            data-onboarding-skip="true"
            className="text-xs text-platform-fg-muted hover:text-platform-fg-primary"
          >
            跳过引导
          </button>
          <div className="flex items-center gap-1.5">
            {stepIndex > 0 ? (
              <Button type="button" size="sm" variant="outline" onClick={() => setStepIndex((i) => i - 1)}>
                上一步
              </Button>
            ) : null}
            {stepIndex < ONBOARDING_STEPS.length - 1 ? (
              <Button type="button" size="sm" onClick={() => setStepIndex((i) => i + 1)} data-onboarding-next="true">
                下一步
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={finishTour} data-onboarding-done="true">
                开始实验
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 通用引导桥接：响应「重放引导」信号与首入开场完成后的引导展示。 */
export function SimulationOnboardingBridge({
  open,
  onOpenReplay,
  onClose,
}: {
  readonly open: boolean;
  readonly onOpenReplay: () => void;
  readonly onClose: () => void;
}) {
  const { replayOnboardingSignal } = useTeachingAnnotations();
  const prevSignalRef = useRef(replayOnboardingSignal);
  useEffect(() => {
    if (replayOnboardingSignal !== prevSignalRef.current) {
      prevSignalRef.current = replayOnboardingSignal;
      onOpenReplay();
    }
  }, [replayOnboardingSignal, onOpenReplay]);
  return <SimulationOnboardingTour open={open} onClose={onClose} />;
}
