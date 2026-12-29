'use client';

import React, { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { AlertTriangle, Lock, Settings2 } from 'lucide-react';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_BASE_CONTROLLERS,
  CONTROL_SHOP_CONFIG,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  getLevelConfigById,
  getTierConfig,
  isOpenLoopUnstableModel,
} from '@/features/control-odyssey/domain/public-api';
import type {
  BaseControllerId,
  CompensatorKind,
  OdysseyStructureId,
} from '@/lib/control-engine/odyssey-types';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { cn } from '@/lib/utils';
import { ControlBlockDiagram } from './ControlBlockDiagram';

interface TuningPanelProps {
  aiSection?: React.ReactNode;
  variant?: 'panel' | 'drawer';
  showBlockDiagram?: boolean;
  isArenaAssigned?: boolean;
}

interface ParamFieldProps {
  label: string;
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accentClass?: string;
  onChange: (value: number) => void;
}

const ParamSliderField: React.FC<ParamFieldProps> = ({
  label,
  ariaLabel,
  value,
  min,
  max,
  step,
  unit = '',
  accentClass = 'accent-primary',
  onChange,
}) => {
  const safeVal = Number.isFinite(value) ? value : min;
  const commitNumeric = (raw: string) => {
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    onChange(Math.min(max, Math.max(min, parsed)));
  };

  return (
    <div className="space-y-1.5 rounded-lg border border-border/70 bg-background/60 p-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            aria-label={`${ariaLabel}数值`}
            min={min}
            max={max}
            step={step}
            value={Number(safeVal.toFixed(3))}
            onChange={(e) => commitNumeric(e.target.value)}
            className="w-20 rounded border border-border bg-card px-1.5 py-0.5 text-right font-mono text-xs text-foreground focus:border-primary focus:outline-none"
          />
          {unit ? <span className="text-[11px] text-muted-foreground">{unit}</span> : null}
        </div>
      </div>
      <input
        aria-label={ariaLabel}
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeVal}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={cn('h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-muted', accentClass)}
      />
      <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
        <span>{min}</span>
        <span>上限 {max}</span>
      </div>
    </div>
  );
};

const ALL_ODYSSEY_STRUCTURES: readonly OdysseyStructureId[] = CONTROL_SHOP_CONFIG.items.map(
  (item) => item.unlocks.structure,
);

const COMPENSATOR_OPTIONS: { kind: CompensatorKind; structure?: OdysseyStructureId; label: string }[] = [
  { kind: 'none', label: '无校正' },
  { kind: 'lead', structure: 'LEAD', label: '超前 Lead' },
  { kind: 'lag', structure: 'LAG', label: '滞后 Lag' },
  { kind: 'lead_lag', structure: 'LEAD_LAG', label: '滞后-超前' },
];

const AUX_MODULES: { id: 'VFB' | 'FF' | 'TWO_DOF' | 'SMITH'; label: string }[] = [
  { id: 'VFB', label: '测速反馈 VFB' },
  { id: 'FF', label: '前馈补偿 FF' },
  { id: 'TWO_DOF', label: '2-DOF 滤波' },
  { id: 'SMITH', label: '史密斯预估' },
];

export const TuningPanel: React.FC<TuningPanelProps> = ({
  aiSection,
  variant = 'panel',
  showBlockDiagram = variant === 'panel',
  isArenaAssigned = false,
}) => {
  const {
    arenaAssigned: storeArenaAssigned,
    controlMode,
    controllerId,
    setControllerId,
    unlockedStructures,
    hardwareLevels,
    currentLevelId,
    currentTier,
    pidParams,
    setPidParams,
    extraParams,
    setExtraParams,
    compensator,
    setCompensator,
    twoDof,
    setTwoDof,
    enableSpeedFeedback,
    setSpeedFeedbackEnabled,
    enableFeedforward,
    setFeedforwardEnabled,
    enableSmithPredictor,
    setSmithPredictorEnabled,
  } = useGameStore(
    useShallow((state) => ({
      arenaAssigned: state.arenaAssigned,
      controlMode: state.controlMode,
      controllerId: state.controllerId,
      setControllerId: state.setControllerId,
      unlockedStructures: state.unlockedStructures,
      hardwareLevels: state.hardwareLevels,
      currentLevelId: state.currentLevelId,
      currentTier: state.currentTier,
      pidParams: state.pidParams,
      setPidParams: state.setPidParams,
      extraParams: state.extraParams,
      setExtraParams: state.setExtraParams,
      compensator: state.compensator,
      setCompensator: state.setCompensator,
      twoDof: state.twoDof,
      setTwoDof: state.setTwoDof,
      enableSpeedFeedback: state.enableSpeedFeedback,
      setSpeedFeedbackEnabled: state.setSpeedFeedbackEnabled,
      enableFeedforward: state.enableFeedforward,
      setFeedforwardEnabled: state.setFeedforwardEnabled,
      enableSmithPredictor: state.enableSmithPredictor,
      setSmithPredictorEnabled: state.setSmithPredictorEnabled,
    })),
  );

  const levelConfig = getLevelConfigById(currentLevelId);
  const tierConfig = getTierConfig(currentLevelId, currentTier);
  const arenaActive = isArenaAssigned || storeArenaAssigned;
  const effectiveStructures = arenaActive ? ALL_ODYSSEY_STRUCTURES : unlockedStructures;
  const effectiveHardwareLevels = arenaActive ? ARENA_STANDARD_HARDWARE_LEVELS : hardwareLevels;

  const bounds = useMemo(
    () => getEffectiveTuningBounds(effectiveStructures, effectiveHardwareLevels, tierConfig.restriction),
    [effectiveStructures, effectiveHardwareLevels, tierConfig.restriction],
  );
  const hwSpecs = useMemo(
    () => getHardwareSpecs(effectiveHardwareLevels, tierConfig.restriction, currentTier),
    [effectiveHardwareLevels, tierConfig.restriction, currentTier],
  );

  const isAuto = controlMode === 'AUTO';
  const hasI = isAuto && (controllerId === 'PI' || controllerId === 'PID');
  const hasD = isAuto && (controllerId === 'PD' || controllerId === 'PID');
  const usedSlots =
    Number(enableSpeedFeedback)
    + Number(enableFeedforward)
    + Number(enableSmithPredictor)
    + Number(twoDof.enabled);

  const labelByStructure = useMemo(() => {
    const map = new Map<OdysseyStructureId, string>();
    for (const item of CONTROL_SHOP_CONFIG.items) {
      map.set(item.unlocks.structure, item.label);
    }
    return map;
  }, []);

  const toggleAuxModule = (id: 'VFB' | 'FF' | 'TWO_DOF' | 'SMITH') => {
    const currentlyEnabled =
      id === 'VFB'
        ? enableSpeedFeedback
        : id === 'FF'
          ? enableFeedforward
          : id === 'SMITH'
            ? enableSmithPredictor
            : twoDof.enabled;
    if (!currentlyEnabled && usedSlots >= bounds.avionicsSlots) return;
    if (id === 'VFB') setSpeedFeedbackEnabled(!enableSpeedFeedback);
    else if (id === 'FF') setFeedforwardEnabled(!enableFeedforward);
    else if (id === 'SMITH') setSmithPredictorEnabled(!enableSmithPredictor);
    else setTwoDof({ enabled: !twoDof.enabled });
  };

  return (
    <div
      className={cn(
        'flex w-full flex-col gap-4 rounded-xl border border-border bg-card/80 text-foreground',
        variant === 'drawer' ? 'p-3' : 'p-4',
      )}
    >
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Settings2 className="h-4 w-4 text-primary" />
          <span>控制器与校正结构整定</span>
        </div>
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-medium',
            isAuto
              ? 'bg-primary/15 text-primary'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
          )}
        >
          {isAuto ? '自动闭环' : '手动舵控'}
        </span>
      </div>

      {/* Base Controller */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-muted-foreground">主控制器结构</div>
        <div className="grid grid-cols-4 gap-2">
          {CONTROL_BASE_CONTROLLERS.map((id: BaseControllerId) => {
            const allowed = bounds.allowedBaseControllers.includes(id);
            const active = isAuto && controllerId === id;
            const selectable = isAuto && allowed;
            return (
              <button
                key={id}
                type="button"
                disabled={!selectable}
                onClick={() => setControllerId(id)}
                className={cn(
                  'flex flex-col items-center justify-center rounded-lg border px-2 py-2 text-xs font-semibold transition',
                  active
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-background/60 text-foreground',
                  !selectable ? 'cursor-not-allowed opacity-45' : 'hover:border-primary/60',
                )}
              >
                <span>{id}</span>
                <span className="mt-0.5 text-[10px] font-normal text-muted-foreground">
                  {allowed ? (labelByStructure.get(id)?.replace(/主控$/, '') ?? id) : '未解锁'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Series Compensator */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-muted-foreground">串联校正网络</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {COMPENSATOR_OPTIONS.map((opt) => {
            const allowed = bounds.allowedCompensators.includes(opt.kind);
            const active = isAuto && compensator.kind === opt.kind;
            const selectable = isAuto && allowed;
            return (
              <button
                key={opt.kind}
                type="button"
                disabled={!selectable}
                onClick={() => setCompensator({ kind: opt.kind })}
                className={cn(
                  'flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition',
                  active
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200'
                    : 'border-border bg-background/60 text-foreground',
                  !selectable ? 'cursor-not-allowed opacity-45' : 'hover:border-cyan-500/60',
                )}
              >
                <span>{opt.label}</span>
                {!allowed && <Lock className="h-3 w-3 text-muted-foreground" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Auxiliary Modules + Slot Cap */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">复合辅助模块</span>
          <span className="font-mono text-muted-foreground">
            航电槽位：{usedSlots} / {bounds.avionicsSlots}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {AUX_MODULES.map((mod) => {
            const unlocked = effectiveStructures.includes(mod.id);
            const banned = bounds.bannedStructures.includes(mod.id);
            const enabled =
              mod.id === 'VFB'
                ? enableSpeedFeedback
                : mod.id === 'FF'
                  ? enableFeedforward
                  : mod.id === 'SMITH'
                    ? enableSmithPredictor
                    : twoDof.enabled;
            const slotBlocked = !enabled && usedSlots >= bounds.avionicsSlots;
            const selectable = isAuto && unlocked && !banned && !slotBlocked;
            const active = isAuto && enabled && !banned;

            return (
              <button
                key={mod.id}
                type="button"
                disabled={!selectable}
                onClick={() => toggleAuxModule(mod.id)}
                className={cn(
                  'flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition',
                  active
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'border-border bg-background/60 text-foreground',
                  !selectable ? 'cursor-not-allowed opacity-45' : 'hover:border-amber-500/60',
                )}
              >
                <span>{mod.label}</span>
                {banned ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-rose-500">
                    <AlertTriangle className="h-3 w-3" />
                    禁用
                  </span>
                ) : !unlocked ? (
                  <Lock className="h-3 w-3 text-muted-foreground" />
                ) : slotBlocked ? (
                  <span className="text-[10px] text-muted-foreground">槽位满</span>
                ) : null}
              </button>
            );
          })}
        </div>
        {isAuto && enableSmithPredictor && isOpenLoopUnstableModel(levelConfig.model) && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
            <span>
              当前关卡属于开环不稳定对象，标准史密斯预估器存在内部发散风险，建议优先采用「超前校正 (Lead) + 2-DOF 前置滤波」稳定穿越。
            </span>
          </div>
        )}
      </div>

      {/* Block Diagram */}
      {showBlockDiagram && (
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-muted-foreground">实时控制结构方框图</div>
          <ControlBlockDiagram
            controlMode={controlMode}
            controllerId={controllerId}
            compensatorKind={compensator.kind}
            enableSpeedFeedback={enableSpeedFeedback}
            enableFeedforward={enableFeedforward}
            enableSmithPredictor={enableSmithPredictor}
            enableTwoDof={twoDof.enabled}
            hasDisturbance={tierConfig.disturbance.type !== 'none'}
            hasDelay={Boolean(levelConfig.model.delay && levelConfig.model.delay > 0)}
          />
        </div>
      )}

      {aiSection ? (
        <div className="rounded-xl border border-border bg-background/60 p-3">{aiSection}</div>
      ) : null}

      {/* Parameter Sliders + Numeric Inputs */}
      {isAuto ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <ParamSliderField
            label="比例增益 Kp"
            ariaLabel="比例增益 Kp"
            value={pidParams.kp}
            min={bounds.kp[0]}
            max={bounds.kp[1]}
            step={0.05}
            onChange={(kp) => setPidParams({ kp })}
          />
          {hasI && (
            <ParamSliderField
              label="积分增益 Ki"
              ariaLabel="积分增益 Ki"
              value={pidParams.ki}
              min={bounds.ki[0]}
              max={bounds.ki[1]}
              step={0.01}
              onChange={(ki) => setPidParams({ ki })}
            />
          )}
          {hasD && (
            <ParamSliderField
              label="微分增益 Kd"
              ariaLabel="微分增益 Kd"
              value={pidParams.kd}
              min={bounds.kd[0]}
              max={bounds.kd[1]}
              step={0.01}
              onChange={(kd) => setPidParams({ kd })}
            />
          )}
          {hasD && hwSpecs.adjustableDerivativeTau && (
            <ParamSliderField
              label="不完全微分滤波 Tf"
              ariaLabel="不完全微分滤波时间常数 Tf"
              value={pidParams.derivativeTau ?? 0.05}
              min={bounds.derivativeTau[0]}
              max={bounds.derivativeTau[1]}
              step={0.01}
              unit="s"
              onChange={(derivativeTau) => setPidParams({ derivativeTau })}
            />
          )}

          {compensator.kind !== 'none' && (
            <>
              <ParamSliderField
                label="校正增益 Kc"
                ariaLabel="串联校正增益 Kc"
                value={compensator.gain}
                min={bounds.compensatorGain[0]}
                max={bounds.compensatorGain[1]}
                step={0.05}
                accentClass="accent-cyan-500"
                onChange={(gain) => setCompensator({ gain })}
              />
              <ParamSliderField
                label="零点角频率 ωz"
                ariaLabel="校正零点频率 ωz"
                value={compensator.zeroFreq}
                min={bounds.compensatorFreq[0]}
                max={bounds.compensatorFreq[1]}
                step={0.05}
                unit="rad/s"
                accentClass="accent-cyan-500"
                onChange={(zeroFreq) => setCompensator({ zeroFreq })}
              />
              <ParamSliderField
                label="极点角频率 ωp"
                ariaLabel="校正极点频率 ωp"
                value={compensator.poleFreq}
                min={bounds.compensatorFreq[0]}
                max={bounds.compensatorFreq[1]}
                step={0.05}
                unit="rad/s"
                accentClass="accent-cyan-500"
                onChange={(poleFreq) => setCompensator({ poleFreq })}
              />
              {compensator.kind === 'lead_lag' && (
                <>
                  <ParamSliderField
                    label="二级零点 ωz2"
                    ariaLabel="第二级校正零点频率 ωz2"
                    value={compensator.zeroFreq2 ?? 1}
                    min={bounds.compensatorFreq[0]}
                    max={bounds.compensatorFreq[1]}
                    step={0.05}
                    unit="rad/s"
                    accentClass="accent-cyan-500"
                    onChange={(zeroFreq2) => setCompensator({ zeroFreq2 })}
                  />
                  <ParamSliderField
                    label="二级极点 ωp2"
                    ariaLabel="第二级校正极点频率 ωp2"
                    value={compensator.poleFreq2 ?? 0.5}
                    min={bounds.compensatorFreq[0]}
                    max={bounds.compensatorFreq[1]}
                    step={0.05}
                    unit="rad/s"
                    accentClass="accent-cyan-500"
                    onChange={(poleFreq2) => setCompensator({ poleFreq2 })}
                  />
                </>
              )}
            </>
          )}

          {enableSpeedFeedback && (
            <>
              <ParamSliderField
                label="测速反馈增益 K_vfb"
                ariaLabel="测速反馈增益 Kvfb"
                value={extraParams.speedFeedbackGain ?? 1.0}
                min={bounds.speedFeedbackGain[0]}
                max={bounds.speedFeedbackGain[1]}
                step={0.05}
                accentClass="accent-teal-500"
                onChange={(speedFeedbackGain) => setExtraParams({ speedFeedbackGain })}
              />
              <ParamSliderField
                label="测速滤波常数 τ"
                ariaLabel="测速反馈滤波时间常数 τ"
                value={extraParams.speedFeedbackTau}
                min={bounds.speedFeedbackTau[0]}
                max={bounds.speedFeedbackTau[1]}
                step={0.02}
                unit="s"
                accentClass="accent-teal-500"
                onChange={(speedFeedbackTau) => setExtraParams({ speedFeedbackTau })}
              />
            </>
          )}

          {enableFeedforward && (
            <ParamSliderField
              label="前馈增益 Kff"
              ariaLabel="前馈增益 Kff"
              value={extraParams.feedforwardGain}
              min={bounds.feedforwardGain[0]}
              max={bounds.feedforwardGain[1]}
              step={0.02}
              accentClass="accent-amber-500"
              onChange={(feedforwardGain) => setExtraParams({ feedforwardGain })}
            />
          )}

          {twoDof.enabled && (
            <ParamSliderField
              label="给定前置滤波 τ_r"
              ariaLabel="给定前置滤波时间常数 τr"
              value={twoDof.tauR}
              min={bounds.twoDofTauR[0]}
              max={bounds.twoDofTauR[1]}
              step={0.02}
              unit="s"
              accentClass="accent-amber-500"
              onChange={(tauR) => setTwoDof({ tauR })}
            />
          )}

          {enableSmithPredictor && (
            <ParamSliderField
              label="预估延时 L_est"
              ariaLabel="史密斯预估延时 Lest"
              value={extraParams.smithDelay}
              min={bounds.smithDelay[0]}
              max={bounds.smithDelay[1]}
              step={0.02}
              unit="s"
              accentClass="accent-cyan-500"
              onChange={(smithDelay) => setExtraParams({ smithDelay })}
            />
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-background/60 p-4 text-center text-xs text-muted-foreground">
          当前为手动舵控模式，潜航中通过 W/S 或 ↑/↓ 控制垂直舵推力增量。
        </div>
      )}
    </div>
  );
};
