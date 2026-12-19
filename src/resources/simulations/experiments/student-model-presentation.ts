import type { ModelStructureValue } from '@/lib/student-model-artifact-contract';

export interface StudentModelIoUnits {
  inputUnit?: string;
  outputUnit?: string;
}

export function studentModelGainUnit(ioContract?: StudentModelIoUnits | null): string | null {
  const inputUnit = ioContract?.inputUnit?.trim();
  const outputUnit = ioContract?.outputUnit?.trim();
  if (!inputUnit || !outputUnit) return null;
  if (outputUnit === '°/s' && inputUnit === '°') return '(°/s)/°';
  if (outputUnit === inputUnit) return '无量纲';
  return `(${outputUnit})/(${inputUnit})`;
}

export function studentModelFormula(structure: ModelStructureValue, ioContract?: StudentModelIoUnits | null) {
  const n = (value:number) => Number(value.toPrecision(4));
  const gainUnit = studentModelGainUnit(ioContract);
  const gainSuffix = gainUnit ? `（K 单位：${gainUnit}）` : '';
  if (structure.kind === 'nomoto1') return `G(s) = ${n(structure.k)} / (${n(structure.t_s)}s + 1)${gainSuffix}`;
  if (structure.kind === 'nomoto2') return `G(s) = ${n(structure.k)} / [(${n(structure.t1_s)}s + 1)(${n(structure.t2_s)}s + 1)]${gainSuffix}`;
  if (structure.kind === 'fopdt') return `G(s) = ${n(structure.k)} exp(−${n(structure.delay_s)}s) / (${n(structure.t_s)}s + 1)${gainSuffix}`;
  if (structure.kind === 'roll_oscillator') {
    const periodS = structure.natural_freq_rad_s > 0 ? (2 * Math.PI) / structure.natural_freq_rad_s : Number.NaN;
    const periodText = Number.isFinite(periodS) ? `（固有周期 T = ${n(periodS)} s）` : '';
    return `ωₙ = ${n(structure.natural_freq_rad_s)} rad/s${periodText}，ζ = ${n(structure.damping)}，G = ${n(structure.control_gain)}`;
  }
  return '三输入三输出低频模型';
}

export interface OperatingPointModelLike {
  id: string;
  label: string;
  channel: string;
  payload: {
    experimentKey?: string;
    structure?: { kind?: string };
    operatingPoint?: Record<string, unknown>;
  };
}

const SOIL_LABELS: Record<string, string> = { sand: '砂土', clay: '黏土', rock: '岩石' };
// Keep aligned with DREDGER_MODE_LABELS in dredger-experiment.ts without creating a circular import.
const MODE_LABELS: Record<string, string> = {
  transit: '自航进场',
  prepare: '准备与落桩',
  spud_hold: '钢桩保持',
  cut_swing: '横移切削',
  pause_cut: '停止切削',
  recover: '抬刀安全保持',
  exit: '退出作业',
};
const CHANNEL_LABELS: Record<string, string> = {
  'rudder-servo': '舵机伺服',
  'azimuth-servo': '吊舱伺服',
  'fin-to-roll': '减摇鳍横摇',
  'winch-speed-to-sway': '实际绞车速度—横移速度',
  'winch-reference-to-sway': '绞车指令—横移速度',
};

export function formatStudentModelOperatingLabel(model: OperatingPointModelLike): string {
  const op = model.payload.operatingPoint ?? {};
  const parts: string[] = [];
  const channelLabel = CHANNEL_LABELS[model.channel];
  if (channelLabel) {
    parts.push(channelLabel);
  }

  const loading = typeof op.loadingRatio === 'number' && Number.isFinite(op.loadingRatio) ? op.loadingRatio : null;
  if (loading !== null && loading > 0 && (model.channel.startsWith('shaft-') || model.payload.experimentKey === 'container' || model.payload.experimentKey === 'lng')) {
    parts.push(`装载 ${loading.toFixed(2)}`);
  }

  const ice = typeof op.iceThicknessM === 'number' && Number.isFinite(op.iceThicknessM) ? op.iceThicknessM : null;
  if (ice !== null && ice > 0) {
    parts.push(`冰厚 ${ice.toFixed(1)} m`);
  }

  const soilRaw = typeof op.dredgerSoil === 'string' ? op.dredgerSoil.trim() : '';
  const dredgerModeRaw = typeof op.dredgerMode === 'string' ? op.dredgerMode.trim() : '';
  const soil = soilRaw ? (SOIL_LABELS[soilRaw] ?? '其他土层') : '';
  const dredgerMode = dredgerModeRaw ? (MODE_LABELS[dredgerModeRaw] ?? '未知工况') : '';
  if (soil || dredgerMode) {
    parts.push([soil, dredgerMode].filter(Boolean).join('/'));
  }

  const speed = typeof op.speedMps === 'number' && Number.isFinite(op.speedMps) ? op.speedMps : null;
  if (speed !== null && speed > 0) {
    parts.push(`${speed.toFixed(1)} m/s`);
  }

  if (parts.length === 0) return model.label;
  const stepMatch = model.label.match(/第\s*(\d+)\s*步/);
  const base = parts.join(' · ');
  return stepMatch ? `${base}（第${stepMatch[1]}步）` : base;
}

export function formatStudentModelOptionLabels<T extends OperatingPointModelLike>(
  models: readonly T[],
): Map<string, string> {
  const baseLabels = models.map((m) => formatStudentModelOperatingLabel(m));
  const counts = new Map<string, number>();
  for (const label of baseLabels) counts.set(label, (counts.get(label) ?? 0) + 1);
  const seen = new Map<string, number>();
  const result = new Map<string, string>();
  models.forEach((model, idx) => {
    const base = baseLabels[idx];
    const total = counts.get(base) ?? 1;
    if (total <= 1) {
      result.set(model.id, base);
      return;
    }
    const ver = (seen.get(base) ?? 0) + 1;
    seen.set(base, ver);
    result.set(model.id, `${base} · 版本${ver}`);
  });
  return result;
}
