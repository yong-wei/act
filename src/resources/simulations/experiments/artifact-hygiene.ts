import type { FrozenVesselStudentModel, VesselModelComparison } from './student-analysis';

export type ArchivedModelReason = 'abnormal' | 'superseded';

export interface ArchivedStudentModel {
  model: FrozenVesselStudentModel;
  reason: ArchivedModelReason;
  reasonLabel: string;
}

export interface PartitionedModels {
  activeModels: FrozenVesselStudentModel[];
  archivedModels: ArchivedStudentModel[];
}

export interface PartitionedComparisons {
  activeComparisons: VesselModelComparison[];
  archivedComparisons: VesselModelComparison[];
}

/**
 * 判断学生辨识的船体或航速模型是否明显参数异常（例如旧版弧度/角度混用导致的 |K| > 5，或功率饱和导致航速模型非正增益 K ≤ 0）。
 */
export function isAbnormalStudentModel(model: FrozenVesselStudentModel): boolean {
  const structure = model.payload.structure;
  if (model.channel === 'rudder-to-yaw') {
    if (structure.kind === 'nomoto1') {
      return !Number.isFinite(structure.k) || Math.abs(structure.k) > 5 || !Number.isFinite(structure.t_s) || structure.t_s <= 0;
    }
    if (structure.kind === 'nomoto2') {
      return !Number.isFinite(structure.k) || Math.abs(structure.k) > 5;
    }
    return false;
  }
  if (model.channel === 'shaft-reference-to-speed' || model.channel === 'shaft-to-speed') {
    if (structure.kind === 'fopdt') {
      return !Number.isFinite(structure.k) || structure.k <= 0 || !Number.isFinite(structure.t_s) || structure.t_s <= 0;
    }
  }
  return false;
}

function modelGroupKey(model: FrozenVesselStudentModel): string {
  const op = model.payload.operatingPoint;
  const speed = op?.speedMps ?? 'default';
  const loading = typeof op?.loadingRatio === 'number' && Number.isFinite(op.loadingRatio)
    ? op.loadingRatio.toFixed(2)
    : 'default';
  const ice = typeof op?.iceThicknessM === 'number' && Number.isFinite(op.iceThicknessM)
    ? op.iceThicknessM.toFixed(2)
    : 'none';
  const soil = op?.dredgerSoil ?? 'none';
  const mode = op?.dredgerMode ?? 'none';
  return `${model.channel}::${model.payload.structure.kind}::${String(speed)}::${loading}::${ice}::${soil}::${mode}`;
}

/**
 * 将同通道同工作点的旧版本模型及历史异常模型归入 archivedModels，仅保留每组最新有效模型作为活跃版本。
 * 不删除任何底层记录，确保后端审核与证据回溯完整可查。
 */
export function partitionFrozenModels(models: readonly FrozenVesselStudentModel[]): PartitionedModels {
  const latestValidByGroup = new Map<string, FrozenVesselStudentModel>();
  const abnormalIds = new Set<string>();

  for (const model of models) {
    if (isAbnormalStudentModel(model)) {
      abnormalIds.add(model.id);
      continue;
    }
    const key = modelGroupKey(model);
    const existing = latestValidByGroup.get(key);
    if (!existing || model.createdAtMs >= existing.createdAtMs) {
      latestValidByGroup.set(key, model);
    }
  }

  const activeIds = new Set(Array.from(latestValidByGroup.values(), (m) => m.id));
  const activeModels: FrozenVesselStudentModel[] = [];
  const archivedModels: ArchivedStudentModel[] = [];

  for (const model of models) {
    if (activeIds.has(model.id)) {
      activeModels.push(model);
    } else if (abnormalIds.has(model.id)) {
      const structure = model.payload.structure;
      const isSpeedChannel = model.channel === 'shaft-reference-to-speed' || model.channel === 'shaft-to-speed';
      const isNegativeSpeedGain = isSpeedChannel
        && structure.kind === 'fopdt'
        && (!Number.isFinite(structure.k) || structure.k <= 0);
      const isInvalidSpeedTimeConstant = isSpeedChannel
        && structure.kind === 'fopdt'
        && (!Number.isFinite(structure.t_s) || structure.t_s <= 0);
      archivedModels.push({
        model,
        reason: 'abnormal',
        reasonLabel: isNegativeSpeedGain
          ? '功率饱和或非线性致非正增益（已自动隔离）'
          : isInvalidSpeedTimeConstant
            ? '时间常数非正或异常（已自动隔离）'
            : '历史异常版本（已自动隐藏）',
      });
    } else {
      archivedModels.push({ model, reason: 'superseded', reasonLabel: '已被新版本替代' });
    }
  }

  return { activeModels, archivedModels };
}

/**
 * 判断模型对照结果是否绑定了已作废的异常模型或存在量级畸变的拟合指标。
 */
export function isAbnormalComparison(
  comp: VesselModelComparison,
  abnormalModelIds: ReadonlySet<string>,
): boolean {
  if (abnormalModelIds.has(comp.modelId)) return true;
  if (comp.actuatorModelId && abnormalModelIds.has(comp.actuatorModelId)) return true;
  const rmse = comp.metrics.rmse;
  if (typeof rmse === 'number' && (!Number.isFinite(rmse) || rmse > 500)) return true;
  const fit = comp.metrics.fit_percent;
  if (typeof fit === 'number' && (!Number.isFinite(fit) || fit < -200)) return true;
  return false;
}

/**
 * 按同模型同运行只保留最新一条正常对照记录，隔离异常历史对照。
 */
export function partitionModelComparisons(
  comparisons: readonly VesselModelComparison[],
  models: readonly FrozenVesselStudentModel[],
): PartitionedComparisons {
  const abnormalModelIds = new Set(models.filter(isAbnormalStudentModel).map((m) => m.id));
  const latestValidByKey = new Map<string, VesselModelComparison>();
  const abnormalIds = new Set<string>();

  for (const comp of comparisons) {
    if (isAbnormalComparison(comp, abnormalModelIds)) {
      abnormalIds.add(comp.id);
      continue;
    }
    const key = `${comp.runId}::${comp.modelId}::${comp.purpose ?? 'validation'}::${comp.mode}`;
    const existing = latestValidByKey.get(key);
    if (!existing || comp.createdAtMs >= existing.createdAtMs) {
      latestValidByKey.set(key, comp);
    }
  }

  const activeIds = new Set(Array.from(latestValidByKey.values(), (c) => c.id));
  const activeComparisons: VesselModelComparison[] = [];
  const archivedComparisons: VesselModelComparison[] = [];

  for (const comp of comparisons) {
    if (activeIds.has(comp.id)) {
      activeComparisons.push(comp);
    } else {
      archivedComparisons.push(comp);
    }
  }

  return { activeComparisons, archivedComparisons };
}
