'use client';

/**
 * 相机视角切换 UI 组件
 * 提供三种预设视角按钮和自由视角状态显示
 */

import { Video, Eye, Compass, Move3d, Minus, Plus, Gauge, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ChromePopoverButton } from '../scene/chrome';
import { EnvironmentPresetSwitcher } from '../scene/environment';
import { SceneQualitySelect } from '../scene/quality';
import { SoundscapeMuteToggle } from '../scene/audio';
import { AnnotationsGridToggle } from '../scene/annotations';
import type { CameraView } from './camera-controller';

export interface CameraViewOption {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: typeof Video;
  readonly description: string;
}

export interface CameraViewSwitcherProps {
  /** 当前相机模式 */
  currentMode: string;
  /** 模式变化回调 */
  onModeChange: (mode: string) => void;
  /** 再次点选当前视图时的复位回调（清空用户偏移、回到标准机位） */
  onViewReset?: () => void;
  /** 预设视角按钮列表（缺省为 主视角/俯瞰/战术 三档） */
  views?: readonly CameraViewOption[];
  /** 自定义样式类名 */
  className?: string;
  /** 是否显示自由视角标签 */
  showFreeLabel?: boolean;
  /** 按钮大小 */
  size?: 'sm' | 'default' | 'lg';
  /** 网格是否启用 */
  gridEnabled?: boolean;
  /** 切换网格显示 */
  onToggleGrid?: () => void;
  /** 当前仿真速度倍率 */
  speedScale?: number;
  /** 调整仿真速度倍率 */
  onSpeedChange?: (nextSpeedScale: number) => void;
  /** 最小仿真速度倍率 */
  minSpeedScale?: number;
  /** 最大仿真速度倍率 */
  maxSpeedScale?: number;
  /** 运行期间滑动窗口实测倍速（低于目标倍速 75% 时展示） */
  actualSpeedScale?: number | null;
  /** 是否开启 3D 降频极速计算模式 */
  fastComputeMode?: boolean;
  /** 切换 3D 降频极速计算模式 */
  onToggleFastCompute?: () => void;
}

const viewModes: Array<{
  id: CameraView;
  label: string;
  shortLabel: string;
  icon: typeof Video;
  description: string;
}> = [
  {
    id: 'chase',
    label: '主视角',
    shortLabel: '主',
    icon: Video,
    description: '从船尾跟随',
  },
  {
    id: 'overhead',
    label: '俯瞰',
    shortLabel: '俯',
    icon: Eye,
    description: '从上方俯视',
  },
  {
    id: 'tactical',
    label: '战术',
    shortLabel: '战',
    icon: Compass,
    description: '45度斜视',
  },
];

const commandButtonInactiveClass =
  'text-platform-fg-secondary hover:bg-platform-action-hover hover:text-platform-fg-primary';
const commandValueClass = 'text-platform-fg-primary';

/**
 * 相机视角切换器
 * 显示三个预设视角按钮，当处于自由视角时显示状态标签
 */
export function CameraViewSwitcher({
  currentMode,
  onModeChange,
  onViewReset,
  views,
  className,
  showFreeLabel = true,
  gridEnabled,
  onToggleGrid,
  speedScale = 1,
  onSpeedChange,
  minSpeedScale = 0.5,
  maxSpeedScale = 8,
  actualSpeedScale = null,
  fastComputeMode = false,
  onToggleFastCompute,
}: CameraViewSwitcherProps) {
  const modes = views ?? viewModes;
  const viewOptions = [...modes, { id: 'free', label: '自由', shortLabel: '自', icon: Move3d, description: '自由观察（不以船为中心）' }];
  const speedPresets = [0.5, 1, 2, 4, 8].filter((value) => value >= minSpeedScale && value <= maxSpeedScale);
  const hasActualLag = typeof actualSpeedScale === 'number'
    && Number.isFinite(actualSpeedScale)
    && actualSpeedScale < speedScale * 0.75;

  const findNextSpeed = (direction: -1 | 1): number => {
    if (speedPresets.length === 0) {
      return speedScale;
    }
    const exactIndex = speedPresets.findIndex((value) => Math.abs(value - speedScale) < 1e-6);
    if (exactIndex >= 0) {
      const nextIndex = Math.min(speedPresets.length - 1, Math.max(0, exactIndex + direction));
      return speedPresets[nextIndex];
    }
    if (direction > 0) {
      return speedPresets.find((value) => value > speedScale) ?? speedPresets[speedPresets.length - 1];
    }
    const reversed = [...speedPresets].reverse();
    return reversed.find((value) => value < speedScale) ?? speedPresets[0];
  };

  const handleDecrease = () => {
    if (!onSpeedChange) {
      return;
    }
    onSpeedChange(findNextSpeed(-1));
  };

  const handleIncrease = () => {
    if (!onSpeedChange) {
      return;
    }
    onSpeedChange(findNextSpeed(1));
  };

  return (
    <div className={cn('sim-hud-actionbar flex items-center gap-1 p-1 max-[360px]:gap-0', className)} data-simulation-local-bottom-tool-strip="camera-controls">
      {/* 视图弹出按钮（底部 chrome 家族；网格开关在弹出层内） */}
      <div data-simulation-local-bottom-toolbar data-simulation-local-bottom-tool-segment="view-switcher" data-command-deck-bottom-tools="edge-adjacent">
        <ChromePopoverButton
          icon={<Video className="h-4 w-4" />}
          label="视图"
          currentLabel={viewOptions.find((mode) => mode.id === currentMode)?.label ?? ''}
          tooltip={`视图：切换观察机位（当前：${viewOptions.find((mode) => mode.id === currentMode)?.label ?? ''}；再次点选当前视图复位标准机位）`}
          options={viewOptions.map((mode) => ({ id: mode.id, label: mode.label, description: mode.description }))}
          currentId={currentMode}
          onSelect={(selected) => {
            if (selected === currentMode) onViewReset?.();
            else onModeChange(selected);
          }}
          dataHook="view"
          ariaLabel="视图"
        />
      </div>

      {/* 自由视角状态标签 */}
      {showFreeLabel && currentMode === 'free' && (
        <Badge
          variant="outline"
          className="border-platform-action-primary bg-platform-action-subtle text-platform-action-primary backdrop-blur-sm"
        >
          <Move3d className="h-3 w-3 mr-1" />
          自由视角
        </Badge>
      )}

      {onSpeedChange ? (
        <div data-simulation-local-bottom-tool-segment="speed-controls" className="flex items-center gap-1">
          <ChromePopoverButton
            icon={<Gauge className="h-4 w-4" />}
            label="速率"
            currentLabel={`${speedScale.toFixed(1)}x`}
            tooltip={`仿真速率：调整播放倍率（当前目标 ${speedScale.toFixed(1)}x${hasActualLag ? `，实测 ${actualSpeedScale!.toFixed(1)}x` : ''}）`}
            options={[]}
            currentId={null}
            onSelect={() => undefined}
            dataHook="rate"
            ariaLabel="速率"
            tail={(
              <div className="flex items-center gap-1 px-2 py-1.5">
                <button type="button" aria-label="减速" onClick={handleDecrease} className="rounded-md border border-platform-fg-primary/15 px-2 py-1 text-xs text-platform-fg-muted transition hover:border-platform-action-primary/50 hover:text-platform-action-primary">
                  <Minus className="h-4 w-4" />
                </button>
                <span className={cn('sim-hud-value min-w-11 text-center text-xs font-semibold', commandValueClass)}>{speedScale.toFixed(1)}x</span>
                <button type="button" aria-label="加速" onClick={handleIncrease} className="rounded-md border border-platform-fg-primary/15 px-2 py-1 text-xs text-platform-fg-muted transition hover:border-platform-action-primary/50 hover:text-platform-action-primary">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}
          />
          {hasActualLag ? (
            <Badge
              variant="outline"
              data-actual-speed-scale={actualSpeedScale!.toFixed(2)}
              title="当前浏览器三维渲染或后台标签限频导致实际推进速度低于目标倍速，可开启「极速计算」释放主线程算力"
              className="border-amber-500/45 bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] text-amber-800 dark:text-amber-200"
            >
              实测 {actualSpeedScale!.toFixed(actualSpeedScale! < 0.1 ? 2 : 1)}x
            </Badge>
          ) : null}
        </div>
      ) : null}

      {onToggleFastCompute ? (
        <button
          type="button"
          data-fast-compute-toggle
          aria-pressed={Boolean(fastComputeMode)}
          onClick={onToggleFastCompute}
          title="降低 3D 画面刷新频率以释放主线程算力，适合长时长仿真或无独显环境，不影响物理精度与曲线采样"
          className={cn(
            'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition',
            fastComputeMode
              ? 'border-platform-action-primary bg-platform-action-primary/18 text-platform-action-primary shadow-[0_0_12px_-4px_hsl(var(--platform-action-primary))]'
              : 'border-platform-fg-primary/15 bg-platform-canvas/40 text-platform-fg-secondary hover:border-platform-action-primary/50 hover:text-platform-fg-primary',
          )}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fastComputeMode ? '极速计算已开' : '极速计算'}</span>
        </button>
      ) : null}

      {/* 底部 chrome 家族单排：环境/画质/音效/标注（网格+教学标注合并控件） */}
      <EnvironmentPresetSwitcher />
      <SceneQualitySelect />
      <SoundscapeMuteToggle />
      <AnnotationsGridToggle gridEnabled={gridEnabled} onToggleGrid={onToggleGrid} />
    </div>
  );
}

/**
 * 紧凑版视角切换器（仅图标）
 */
export function CameraViewSwitcherCompact({
  currentMode,
  onModeChange,
  className,
}: Omit<CameraViewSwitcherProps, 'showFreeLabel' | 'size'>) {
  return (
    <div className={cn('flex rounded-lg border border-platform-border-strong bg-platform-surface-overlay/86 p-0.5 backdrop-blur-sm', className)}>
      {viewModes.map((mode) => {
        const Icon = mode.icon;
        const isActive = currentMode === mode.id;

        return (
          <button type="button"
            key={mode.id}
            onClick={() => onModeChange(mode.id)}
            className={cn(
              'p-1.5 rounded transition-all',
              isActive
                ? 'bg-platform-fg-primary text-platform-fg-inverse'
                : commandButtonInactiveClass
            )}
            title={mode.label}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
      {currentMode === 'free' && (
        <div className="p-1.5 text-platform-action-primary" title="自由视角">
          <Move3d className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
