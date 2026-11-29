'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { GraduationCap } from 'lucide-react';

import { ChromePopoverButton } from '../chrome';

import { DEFAULT_TEACHING_ANNOTATIONS_VISIBLE } from './annotation-logic';

export type WaterCutawayMode = 'auto' | 'on' | 'off';

interface TeachingAnnotationsContextValue {
  readonly showAnnotations: boolean;
  readonly setShowAnnotations: (visible: boolean) => void;
  /** 水面局部教学透视窗模式：自动（随步骤脚本） / 常开 / 关。 */
  readonly waterCutawayMode: WaterCutawayMode;
  readonly setWaterCutawayMode: (mode: WaterCutawayMode) => void;
  readonly cycleWaterCutawayMode: () => void;
  /** 船壳半剖透视（X-Ray）手动开关：开启后高亮内部货舱/水下执行器。 */
  readonly hullXRay: boolean;
  readonly setHullXRay: (enabled: boolean) => void;
  /** 3D 推力/升力/故障矢量显隐开关（默认开）。 */
  readonly showForceVectors: boolean;
  readonly setShowForceVectors: (visible: boolean) => void;
  /** 科普导演级分步运镜开关（默认开；鼠标拖拽随时中断交回用户）。 */
  readonly directorEnabled: boolean;
  readonly setDirectorEnabled: (enabled: boolean) => void;
  /** 重播当前步骤导演运镜递增信号。 */
  readonly replayDirectorSignal: number;
  readonly triggerReplayDirector: () => void;
  /** 手动重新唤起界面功能引导蒙版信号。 */
  readonly replayOnboardingSignal: number;
  readonly triggerReplayOnboarding: () => void;
}

const TeachingAnnotationsContext = createContext<TeachingAnnotationsContextValue | null>(null);

const CUTAWAY_ORDER: readonly WaterCutawayMode[] = ['auto', 'on', 'off'];
const CUTAWAY_LABEL: Record<WaterCutawayMode, string> = {
  auto: '自动',
  on: '常开',
  off: '关',
};

/** 教学标注与科普视觉开关状态：标注默认关闭（实际航迹线不受其控制，始终显示）。 */
export function TeachingAnnotationsProvider({ children }: { readonly children: ReactNode }) {
  const [showAnnotations, setShowAnnotations] = useState(DEFAULT_TEACHING_ANNOTATIONS_VISIBLE);
  const [waterCutawayMode, setWaterCutawayMode] = useState<WaterCutawayMode>('auto');
  const [hullXRay, setHullXRay] = useState(false);
  const [showForceVectors, setShowForceVectors] = useState(true);
  const [directorEnabled, setDirectorEnabled] = useState(true);
  const [replayDirectorSignal, setReplayDirectorSignal] = useState(0);
  const [replayOnboardingSignal, setReplayOnboardingSignal] = useState(0);

  const value = useMemo<TeachingAnnotationsContextValue>(
    () => ({
      showAnnotations,
      setShowAnnotations,
      waterCutawayMode,
      setWaterCutawayMode,
      cycleWaterCutawayMode: () => {
        setWaterCutawayMode((prev) => {
          const idx = CUTAWAY_ORDER.indexOf(prev);
          return CUTAWAY_ORDER[(idx + 1) % CUTAWAY_ORDER.length];
        });
      },
      hullXRay,
      setHullXRay,
      showForceVectors,
      setShowForceVectors,
      directorEnabled,
      setDirectorEnabled,
      replayDirectorSignal,
      triggerReplayDirector: () => setReplayDirectorSignal((n) => n + 1),
      replayOnboardingSignal,
      triggerReplayOnboarding: () => setReplayOnboardingSignal((n) => n + 1),
    }),
    [
      showAnnotations,
      waterCutawayMode,
      hullXRay,
      showForceVectors,
      directorEnabled,
      replayDirectorSignal,
      replayOnboardingSignal,
    ],
  );
  return (
    <TeachingAnnotationsContext.Provider value={value}>
      {children}
    </TeachingAnnotationsContext.Provider>
  );
}

export function useTeachingAnnotations(): TeachingAnnotationsContextValue {
  const value = useContext(TeachingAnnotationsContext);
  if (!value) throw new Error('useTeachingAnnotations must be used within TeachingAnnotationsProvider');
  return value;
}

/** 安全可选 Hook：供未包裹 TeachingAnnotationsProvider 的实验室/预览页消费。 */
export function useOptionalTeachingAnnotations(): TeachingAnnotationsContextValue | null {
  return useContext(TeachingAnnotationsContext);
}

/** 标注与教学视角语义控制（底部 chrome 家族弹出式）：网格、教学标注、水面透视、船壳透视、力学矢量与科普运镜统一收纳。 */
export function AnnotationsGridToggle({
  className,
  gridEnabled,
  onToggleGrid,
}: {
  readonly className?: string;
  readonly gridEnabled?: boolean;
  readonly onToggleGrid?: () => void;
}) {
  const {
    showAnnotations,
    setShowAnnotations,
    waterCutawayMode,
    cycleWaterCutawayMode,
    hullXRay,
    setHullXRay,
    showForceVectors,
    setShowForceVectors,
    directorEnabled,
    setDirectorEnabled,
    triggerReplayDirector,
    triggerReplayOnboarding,
  } = useTeachingAnnotations();
  const stateLabel = showAnnotations && gridEnabled ? '双开' : showAnnotations ? '标注' : gridEnabled ? '网格' : '关';
  return (
    <div className={className} data-teaching-annotations={showAnnotations} data-simulation-local-bottom-tool-segment="annotations-grid-toggle">
      <ChromePopoverButton
        icon={<GraduationCap className="h-4 w-4" />}
        label="标注"
        currentLabel={stateLabel}
        tooltip={`教学视角与标注：网格（${gridEnabled ? '开' : '关'}）· 标注（${showAnnotations ? '开' : '关'}）· 水面透视（${CUTAWAY_LABEL[waterCutawayMode]}）· 运镜（${directorEnabled ? '开' : '关'}）`}
        options={[]}
        currentId={null}
        onSelect={() => undefined}
        dataHook="annotations"
        ariaLabel="标注"
        tail={(
          <div className="min-w-28 space-y-0.5">
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(gridEnabled)}
              data-grid-toggle="true"
              onClick={onToggleGrid}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>网格</span>
              <span className={gridEnabled ? 'font-medium text-platform-fg-primary' : ''}>{gridEnabled ? '开' : '关'}</span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={showAnnotations}
              data-teaching-annotations={showAnnotations}
              onClick={() => setShowAnnotations(!showAnnotations)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>教学标注</span>
              <span className={showAnnotations ? 'font-medium text-platform-fg-primary' : ''}>{showAnnotations ? '开' : '关'}</span>
            </button>
            <div className="my-1 border-t border-platform-border" />
            <button
              type="button"
              data-water-cutaway-toggle={waterCutawayMode}
              onClick={cycleWaterCutawayMode}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>水面透视</span>
              <span className={waterCutawayMode !== 'off' ? 'font-medium text-platform-fg-primary' : ''}>{CUTAWAY_LABEL[waterCutawayMode]}</span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={hullXRay}
              data-hull-xray-toggle={hullXRay}
              onClick={() => setHullXRay(!hullXRay)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>船壳透视</span>
              <span className={hullXRay ? 'font-medium text-platform-fg-primary' : ''}>{hullXRay ? '开' : '关'}</span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={showForceVectors}
              data-force-vectors-toggle={showForceVectors}
              onClick={() => setShowForceVectors(!showForceVectors)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>力学矢量</span>
              <span className={showForceVectors ? 'font-medium text-platform-fg-primary' : ''}>{showForceVectors ? '开' : '关'}</span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={directorEnabled}
              data-director-camera-toggle={directorEnabled}
              onClick={() => setDirectorEnabled(!directorEnabled)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs text-platform-fg-muted hover:text-platform-fg-primary"
            >
              <span>科普运镜</span>
              <span className={directorEnabled ? 'font-medium text-platform-fg-primary' : ''}>{directorEnabled ? '开' : '关'}</span>
            </button>
            {directorEnabled ? (
              <button
                type="button"
                data-director-replay="true"
                onClick={triggerReplayDirector}
                className="mt-1 flex w-full items-center justify-center rounded-md border border-platform-border px-2 py-1 text-[11px] font-medium text-platform-fg-secondary transition hover:border-platform-action-primary/50 hover:text-platform-action-primary"
              >
                重播本步运镜
              </button>
            ) : null}
            <button
              type="button"
              data-onboarding-replay="true"
              onClick={triggerReplayOnboarding}
              className="mt-0.5 flex w-full items-center justify-center rounded-md border border-platform-border px-2 py-1 text-[11px] font-medium text-platform-fg-secondary transition hover:border-platform-action-primary/50 hover:text-platform-action-primary"
            >
              界面功能引导
            </button>
          </div>
        )}
      />
    </div>
  );
}
