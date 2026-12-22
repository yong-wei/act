'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Send, ShieldAlert } from 'lucide-react';

import type {
  StaticShipCruiseMode,
  StaticShipCruiseResult,
} from '@/resources/control-system/analysis/types';

export interface ShipCruiseControlState {
  mode: StaticShipCruiseMode;
  feedbackGainK: number;
  windDisturbanceD: number;
  actualCoeffA: number;
  noiseStepDn: number;
  constantBiasN: number;
  positiveFeedbackNotice: boolean;
  exploredModes: StaticShipCruiseMode[];
  minK: number;
  maxK: number;
  testedWind: boolean;
  testedLoad: boolean;
  testedNoise: boolean;
}

export const INITIAL_SHIP_CRUISE_STATE: ShipCruiseControlState = {
  mode: 'prop_negative',
  feedbackGainK: 4.5,
  windDisturbanceD: -1.0,
  actualCoeffA: 2.0,
  noiseStepDn: 0.2,
  constantBiasN: 0.0,
  positiveFeedbackNotice: false,
  exploredModes: ['prop_negative'],
  minK: 4.5,
  maxK: 4.5,
  testedWind: true,
  testedLoad: false,
  testedNoise: true,
};

const MODE_LABELS: Record<StaticShipCruiseMode, { short: string; label: string; rule: string }> = {
  open_loop_fixed: { short: '固定开环', label: '固定开环', rule: 'u = 5（不看实际航速）' },
  prop_negative: { short: '纯比例', label: '纯比例负反馈', rule: 'u = K(10 - yₘ)' },
  ff_disturbance: { short: '扰动前馈', label: '按可测扰动前馈', rule: 'u = 5 - d̂（测风补偿）' },
  target_ff_plus_fb: { short: '目标前馈+反馈', label: '目标前馈＋负反馈', rule: 'u = 5 + K(10 - yₘ)' },
  dist_ff_plus_fb: { short: '扰动前馈+反馈', label: '可测扰动前馈＋温和负反馈', rule: 'u = 5 - d̂ + K(10 - yₘ)' },
};

const ENGINEERING_FIX_OPTIONS = [
  { value: 'dist_ff_plus_fb', label: '按测得风速加扰动前馈＋保留温和负反馈（K ≤ 6.0）' },
  { value: 'sensor_smoothing', label: '保留满足抗风要求的反馈增益（K ≥ 9.5）＋对测速读数做平滑滤波削弱快抖动' },
  { value: 'target_ff_only', label: '仅加基础目标前馈（u = 5 + Ke，无扰动补偿与滤波）' },
  { value: 'increase_k_only', label: '继续把单个固定反馈增益 K 调大到 9.5 以上' },
] as const;

export function ShipCruiseStaticLabPanel({
  title,
  state,
  result,
  isLoading,
  error,
  canSubmit,
  submitted,
  submitLabel,
  compactMobile = false,
  onChangeState,
  onReset,
  onSubmitPayload,
}: {
  title?: string;
  state: ShipCruiseControlState;
  result: StaticShipCruiseResult | null | undefined;
  isLoading: boolean;
  error: string | null;
  canSubmit: boolean;
  submitted: boolean;
  submitLabel?: string;
  compactMobile?: boolean;
  onChangeState: (updater: (prev: ShipCruiseControlState) => ShipCruiseControlState) => void;
  onReset: () => void;
  onSubmitPayload?: (payload: Record<string, string>) => Promise<void> | void;
}) {
  const [conflictIdentified, setConflictIdentified] = useState(false);
  const [engineeringFix, setEngineeringFix] = useState<string>('dist_ff_plus_fb');
  const [submitting, setSubmitting] = useState(false);

  const isFeedbackMode =
    state.mode === 'prop_negative' ||
    state.mode === 'target_ff_plus_fb' ||
    state.mode === 'dist_ff_plus_fb';

  const setMode = (mode: StaticShipCruiseMode) => {
    onChangeState((prev) => ({
      ...prev,
      mode,
      exploredModes: prev.exploredModes.includes(mode)
        ? prev.exploredModes
        : [...prev.exploredModes, mode],
    }));
  };

  const setGainK = (nextK: number) => {
    onChangeState((prev) => ({
      ...prev,
      feedbackGainK: nextK,
      minK: Math.min(prev.minK, nextK),
      maxK: Math.max(prev.maxK, nextK),
    }));
  };

  const handleSubmit = async () => {
    if (!onSubmitPayload || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitPayload({
        controlMode: state.mode,
        K: state.feedbackGainK.toFixed(1),
        windDisturbanceD: state.windDisturbanceD.toFixed(1),
        coeffA: state.actualCoeffA.toFixed(1),
        noiseStepDn: state.noiseStepDn.toFixed(1),
        conflictIdentified: String(conflictIdentified),
        engineeringFix,
        exploredModes: state.exploredModes.join(','),
        minK: state.minK.toFixed(1),
        maxK: state.maxK.toFixed(1),
        testedWind: String(state.testedWind),
        testedLoad: String(state.testedLoad),
        testedNoise: String(state.testedNoise),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const bars = result?.comparisonBars ?? [];

  return (
    <div
      data-testid="control-stage-lab"
      data-lab-scene="ship_cruise_static_lab"
      className="flex h-full w-full flex-col gap-2.5 p-3"
    >
      {/* Top status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[20px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
            {title || '远洋船舶定速巡航 · 工程代价与增益权衡台'}
          </span>
          {result && (
            <>
              <span
                data-testid="ship-wind-badge"
                className="rounded-full px-3 py-0.5 text-[19px] font-bold"
                style={{
                  backgroundColor: result.windConstraintMet ? 'var(--stage-stable-soft)' : 'var(--stage-unstable-soft)',
                  color: result.windConstraintMet ? 'var(--stage-stable)' : 'var(--stage-unstable)',
                }}
              >
                逆风掉速 ≤ 0.1 节：{result.windConstraintMet ? '达标' : '未达标'}
              </span>
              <span
                data-testid="ship-noise-badge"
                className="rounded-full px-3 py-0.5 text-[19px] font-bold"
                style={{
                  backgroundColor: result.noiseConstraintMet ? 'var(--stage-stable-soft)' : 'var(--stage-unstable-soft)',
                  color: result.noiseConstraintMet ? 'var(--stage-stable)' : 'var(--stage-unstable)',
                }}
              >
                指令突变 ≤ 1.2：{result.noiseConstraintMet ? '达标' : '超限'}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-[19px] font-semibold"
          style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink-muted)' }}
        >
          <RotateCcw className="h-4 w-4" />
          重置实验
        </button>
      </div>

      {/* Mode tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(MODE_LABELS) as StaticShipCruiseMode[]).map((modeKey) => {
          const active = state.mode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              data-testid={`ship-mode-${modeKey}`}
              onClick={() => setMode(modeKey)}
              className="rounded-xl border px-3 py-1.5 text-[19px] font-bold transition-colors"
              style={{
                backgroundColor: active ? 'var(--stage-accent)' : 'var(--stage-surface-elevated)',
                borderColor: active ? 'var(--stage-accent)' : 'var(--stage-border)',
                color: active ? '#fff' : 'var(--stage-ink)',
              }}
            >
              {MODE_LABELS[modeKey].label}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="ship-positive-feedback-toggle"
          onClick={() =>
            onChangeState((prev) => ({ ...prev, positiveFeedbackNotice: !prev.positiveFeedbackNotice }))
          }
          className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[19px] font-bold"
          style={{
            backgroundColor: state.positiveFeedbackNotice ? 'var(--stage-unstable-soft)' : 'var(--stage-surface)',
            borderColor: state.positiveFeedbackNotice ? 'var(--stage-unstable)' : 'var(--stage-border)',
            color: state.positiveFeedbackNotice ? 'var(--stage-unstable)' : 'var(--stage-ink-muted)',
          }}
        >
          <ShieldAlert className="h-4 w-4" />
          极性接反警示
        </button>
      </div>

      {state.positiveFeedbackNotice && (
        <div
          data-testid="ship-positive-feedback-warning"
          className="flex items-start gap-2 rounded-xl border px-4 py-2 text-[19px]"
          style={{
            backgroundColor: 'var(--stage-unstable-soft)',
            borderColor: 'var(--stage-unstable)',
            color: 'var(--stage-unstable)',
          }}
        >
          <AlertTriangle className="mt-1 h-5 w-5 shrink-0" />
          <div>
            <strong>反例提醒（正反馈极性接反）</strong>：若测速偏高反而加大推力、偏低反而减小推力，控制动作会沿偏离方向继续助长偏差；常规稳速任务必须严防接成正反馈。
          </div>
        </div>
      )}

      {/* Main metrics + 5-mode Rust bar visual */}
      {error ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border p-6 text-[20px] font-bold" style={{ borderColor: 'var(--stage-unstable)', color: 'var(--stage-unstable)' }}>
          数值内核暂时不可用：{error}
        </div>
      ) : !result ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border p-6 text-[20px]" style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink-muted)' }}>
          {isLoading ? '正在计算船舶稳态与噪声响应…' : '等待计算结果…'}
        </div>
      ) : (
        <div className={`grid min-h-0 flex-1 ${compactMobile ? 'grid-cols-1 gap-2' : 'grid-cols-12 gap-3'}`}>
          {/* Left 7: SVG comparison bars backed 100% by Rust comparisonBars */}
          <div
            className={`${compactMobile ? '' : 'col-span-7'} flex flex-col justify-between rounded-xl border p-3`}
            style={{ backgroundColor: 'var(--stage-bg)', borderColor: 'var(--stage-border)' }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[17px] font-bold leading-snug" style={{ color: 'var(--stage-ink-strong)' }}>
              <span>五方案稳态航速与噪声冲击对照（目标 r = 10.0 节）</span>
              <span className="shrink-0 text-[16px] font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>
                {MODE_LABELS[state.mode].rule}
              </span>
            </div>

            <svg viewBox="0 0 680 250" className="min-h-0 w-full flex-1" role="img" aria-label="五种巡航方案航速与指令突变对照图">
              {/* Target 10.0 line in left subplot (y range 7..11.5) */}
              <line x1="48" y1="68" x2="388" y2="68" stroke="var(--stage-ink-subtle)" strokeDasharray="6 4" strokeWidth="1.8" />
              <text x="44" y="73" textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-ink-muted)">10</text>
              <text x="44" y="138" textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-ink-muted)">8.5</text>
              <text x="44" y="206" textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-ink-muted)">7.0</text>
              <line x1="48" y1="22" x2="48" y2="206" stroke="var(--stage-border-strong)" strokeWidth="2" />
              <line x1="48" y1="206" x2="388" y2="206" stroke="var(--stage-border-strong)" strokeWidth="2" />

              {bars.map((entry, idx) => {
                const xBase = 60 + idx * 66;
                const mapSpeedY = (v: number) => 206 - Math.max(0, Math.min(4.5, v - 7.0)) / 4.5 * 176;
                const calmY = mapSpeedY(entry.calmSteadySpeed);
                const actY = mapSpeedY(entry.actualSteadySpeed);
                const isSelected = entry.mode === state.mode;
                return (
                  <g key={entry.mode}>
                    {isSelected && (
                      <rect x={xBase - 4} y={24} width={56} height={182} rx={6} fill="var(--stage-accent-soft, rgba(37,99,235,0.08))" />
                    )}
                    <rect x={xBase} y={calmY} width={20} height={Math.max(2, 206 - calmY)} rx={3} fill="var(--stage-accent)" opacity={0.85} />
                    <rect x={xBase + 24} y={actY} width={20} height={Math.max(2, 206 - actY)} rx={3} fill={entry.windExtraDrop <= 0.100001 ? 'var(--stage-stable)' : 'var(--stage-amber, #d97706)'} />
                    <text x={xBase + 22} y={228} textAnchor="middle" fontSize="13.5" fontWeight={isSelected ? '800' : '600'} fill="var(--stage-ink)">
                      {MODE_LABELS[entry.mode].short}
                    </text>
                  </g>
                );
              })}

              {/* Right subplot: |Δu| vs 1.2 limit */}
              <line x1="428" y1="22" x2="428" y2="206" stroke="var(--stage-border-strong)" strokeWidth="2" />
              <line x1="428" y1="206" x2="665" y2="206" stroke="var(--stage-border-strong)" strokeWidth="2" />
              <line x1="428" y1={206 - (1.2 / 3.0) * 176} x2="665" y2={206 - (1.2 / 3.0) * 176} stroke="var(--stage-unstable)" strokeDasharray="6 4" strokeWidth="1.8" />
              <text x="665" y={206 - (1.2 / 3.0) * 176 - 6} textAnchor="end" fontSize="13.5" fontWeight="700" fill="var(--stage-unstable)">
                限值 1.2
              </text>

              {bars.map((entry, idx) => {
                const xBar = 440 + idx * 45;
                const val = Math.min(3.0, entry.noiseAbsDeltaU);
                const h = Math.max(2, (val / 3.0) * 176);
                const y = 206 - h;
                const ok = entry.noiseAbsDeltaU <= 1.2 + 1e-9;
                return (
                  <g key={`du-${entry.mode}`}>
                    <rect x={xBar} y={y} width={28} height={h} rx={4} fill={ok ? 'var(--stage-stable)' : 'var(--stage-unstable)'} />
                    <text x={xBar + 14} y={y - 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--stage-ink)">
                      {entry.noiseAbsDeltaU.toFixed(1)}
                    </text>
                    <text x={xBar + 14} y={228} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--stage-ink-muted)">
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
              <text x="546" y="246" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--stage-ink-muted)">
                单步测速噪声指令突变量 |Δu|（1~5 对应左侧五方案）
              </text>
            </svg>
          </div>

          {/* Right 5: Quant readouts */}
          <div className={`${compactMobile ? '' : 'col-span-5'} flex flex-col justify-between gap-2 rounded-xl border p-3`} style={{ backgroundColor: 'var(--stage-surface)', borderColor: 'var(--stage-border)' }}>
            <div className="grid grid-cols-2 gap-2 text-[19px]">
              <div className="rounded-lg p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                <div className="text-[19px]" style={{ color: 'var(--stage-ink-muted)' }}>当前稳态航速</div>
                <div data-testid="ship-actual-speed" className="font-mono text-[24px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                  {result.actualSteadySpeed.toFixed(3)} 节
                </div>
              </div>
              <div className="rounded-lg p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                <div className="text-[19px]" style={{ color: 'var(--stage-ink-muted)' }}>逆风额外掉速</div>
                <div data-testid="ship-wind-drop" className="font-mono text-[24px] font-bold" style={{ color: result.windConstraintMet ? 'var(--stage-stable)' : 'var(--stage-unstable)' }}>
                  {result.windExtraDrop.toFixed(3)} 节
                </div>
              </div>
              <div className="rounded-lg p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                <div className="text-[19px]" style={{ color: 'var(--stage-ink-muted)' }}>单步噪声 |Δu|</div>
                <div data-testid="ship-noise-du" className="font-mono text-[24px] font-bold" style={{ color: result.noiseConstraintMet ? 'var(--stage-stable)' : 'var(--stage-unstable)' }}>
                  {result.noiseAbsDeltaU.toFixed(2)} 单位
                </div>
              </div>
              <div className="rounded-lg p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                <div className="text-[19px]" style={{ color: 'var(--stage-ink-muted)' }}>稳态推进指令 u</div>
                <div className="font-mono text-[24px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                  {result.steadyControlU.toFixed(2)}
                </div>
              </div>
            </div>

            {state.constantBiasN !== 0 && result.biasSteadySpeed != null && (
              <div data-testid="ship-constant-bias-note" className="rounded-lg border px-3 py-2 text-[19px]" style={{ borderColor: 'var(--stage-amber, #d97706)', backgroundColor: 'var(--stage-amber-soft, rgba(217,119,6,0.1))' }}>
                恒定多读 +0.2 节偏置对照：稳态航速变为 <strong>{result.biasSteadySpeed.toFixed(2)} 节</strong>（与单步瞬时冲击区分）
              </div>
            )}

            {result.singleKConflictExists && (
              <div className="rounded-lg px-3 py-2 text-[19px] font-semibold" style={{ backgroundColor: 'var(--stage-surface-elevated)', color: 'var(--stage-ink)' }}>
                单比例边界提示：抗风要求 K ≥ {result.minKForWind?.toFixed(1)}，而噪声硬限要求 K ≤ {result.maxKForNoise?.toFixed(1)}。
                {state.mode === 'prop_negative' && state.feedbackGainK === 0 && '（注意 K = 0 时纯比例指令 u = 0，不是开环 u = 5）'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Controls row */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2"
        style={{ backgroundColor: 'var(--stage-surface-elevated)', borderColor: 'var(--stage-border)' }}
      >
        <div className="flex flex-1 flex-wrap items-center gap-4 text-[19px]">
          <label className="flex min-w-[240px] flex-1 items-center gap-2 font-bold">
            <span className="shrink-0">
              反馈增益 K = {state.feedbackGainK.toFixed(1)}
              {!isFeedbackMode && '（当前无反馈，K 不生效）'}
            </span>
            <input
              type="range"
              data-testid="ship-slider-k"
              min={0}
              max={15}
              step={0.5}
              disabled={!isFeedbackMode}
              value={state.feedbackGainK}
              onChange={(e) => setGainK(Number(e.target.value))}
              className="flex-1 accent-sky-600 disabled:opacity-45"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            {[0, 4.5, 6.0, 9.5].map((presetK) => (
              <button
                key={presetK}
                type="button"
                disabled={!isFeedbackMode}
                onClick={() => setGainK(presetK)}
                className="rounded-lg border px-2 py-0.5 text-[19px] font-bold disabled:opacity-40"
                style={{
                  borderColor: Math.abs(state.feedbackGainK - presetK) < 0.01 ? 'var(--stage-accent)' : 'var(--stage-border)',
                  color: 'var(--stage-ink)',
                }}
              >
                K={presetK}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="ship-toggle-wind"
            onClick={() =>
              onChangeState((prev) => ({
                ...prev,
                windDisturbanceD: prev.windDisturbanceD === 0 ? -1.0 : 0.0,
                testedWind: true,
              }))
            }
            className="rounded-lg border px-2.5 py-0.5 font-bold"
            style={{
              backgroundColor: state.windDisturbanceD < 0 ? 'var(--stage-amber-soft, rgba(217,119,6,0.14))' : 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
            }}
          >
            逆风 d = {state.windDisturbanceD.toFixed(1)}
          </button>

          <button
            type="button"
            data-testid="ship-toggle-load"
            onClick={() =>
              onChangeState((prev) => ({
                ...prev,
                actualCoeffA: prev.actualCoeffA === 2.0 ? 1.8 : 2.0,
                testedLoad: true,
              }))
            }
            className="rounded-lg border px-2.5 py-0.5 font-bold"
            style={{
              backgroundColor: state.actualCoeffA < 2.0 ? 'var(--stage-amber-soft, rgba(217,119,6,0.14))' : 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
            }}
          >
            满载系数 a = {state.actualCoeffA.toFixed(1)}
          </button>

          <button
            type="button"
            data-testid="ship-toggle-noise"
            onClick={() =>
              onChangeState((prev) => ({
                ...prev,
                noiseStepDn: prev.noiseStepDn === 0 ? 0.2 : 0.0,
                testedNoise: true,
              }))
            }
            className="rounded-lg border px-2.5 py-0.5 font-bold"
            style={{
              backgroundColor: state.noiseStepDn > 0 ? 'var(--stage-amber-soft, rgba(217,119,6,0.14))' : 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
            }}
          >
            测速单步 Δn = {state.noiseStepDn > 0 ? '+0.2' : '0.0'}
          </button>

          <button
            type="button"
            data-testid="ship-toggle-bias"
            onClick={() =>
              onChangeState((prev) => ({
                ...prev,
                constantBiasN: prev.constantBiasN === 0 ? 0.2 : 0.0,
              }))
            }
            className="rounded-lg border px-2.5 py-0.5 font-bold"
            style={{
              backgroundColor: state.constantBiasN > 0 ? 'var(--stage-accent-soft, rgba(37,99,235,0.14))' : 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
            }}
          >
            恒定偏置 {state.constantBiasN > 0 ? '+0.2 节' : '关闭'}
          </button>
        </div>

        {canSubmit && onSubmitPayload && (
          <div className="flex flex-wrap items-center gap-3 border-t pt-2 w-full text-[19px]" style={{ borderColor: 'var(--stage-border)' }}>
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                data-testid="ship-conflict-checkbox"
                checked={conflictIdentified}
                onChange={(e) => setConflictIdentified(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              <span>确认存在冲突：单靠固定 K 无法同时满足抗风 ≤ 0.1 节与 |Δu| ≤ 1.2</span>
            </label>

            <select
              data-testid="ship-engineering-fix-select"
              value={engineeringFix}
              onChange={(e) => setEngineeringFix(e.target.value)}
              className="rounded-lg border px-3 py-1 text-[19px] font-semibold"
              style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-surface)', color: 'var(--stage-ink)' }}
            >
              {ENGINEERING_FIX_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              data-testid="ship-submit-btn"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-[19px] font-bold text-white disabled:opacity-45"
              style={{ backgroundColor: submitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
            >
              {submitted ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {submitted ? '已提交（可修改重交）' : submitLabel ?? '提交权衡方案'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
