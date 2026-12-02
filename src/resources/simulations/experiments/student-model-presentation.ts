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
