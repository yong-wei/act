/**
 * @vitest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
let lastSketchRecognized: ((verdict: { sketchKind: string; sketchBlank: boolean; sketchEvaluation: string }) => void) | null = null;
vi.mock('../simulations/sketch-pad', () => ({
  SketchPad: ({ onRecognized }: { onRecognized?: (verdict: { sketchKind: string; sketchBlank: boolean; sketchEvaluation: string }) => void }) => {
    lastSketchRecognized = onRecognized ?? null;
    return <div data-mock-sketch-pad />;
  },
}));

import { isAbnormalStudentModel, partitionFrozenModels } from '../experiments/artifact-hygiene';
import { containerCourseDefaultSettings, isUsableContainerSpeedModel, type ContainerCourseSettings } from '../experiments/container-course';
import { ContainerCourseControls } from '../experiments/container-course-controls';
import { formatContainerModelTag, hasValidContainerModelBank } from '../experiments/container-step-specs';
import { detectComparisonAnomalies } from '../experiments/curve-anomaly-detector';
import { computeResidualDiagnostics } from '../experiments/mismatch-diagnostics';
import type { FrozenVesselStudentModel, VesselModelComparison } from '../experiments/student-analysis';
import { formatStudentModelOperatingLabel, formatStudentModelOptionLabels } from '../experiments/student-model-presentation';
import { defaultWindowForRun } from '../experiments/vessel-workbench-policy';
import { useFastComputeMode } from '../simulations/use-fast-compute-mode';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';
import { StepPredictionStage } from '../simulations/vessel-step-structured-fields';
import type { StepPredictionSpec } from '../simulations/vessel-experiment';

const roots: Array<{ root: Root; host: HTMLElement }> = [];
function mount(element: React.ReactElement): HTMLElement {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(element);
  });
  roots.push({ root, host });
  return host;
}

afterEach(() => {
  while (roots.length > 0) {
    const item = roots.pop()!;
    act(() => {
      item.root.unmount();
    });
    item.host.remove();
  }
  vi.restoreAllMocks();
});

const baseSpeedModel: FrozenVesselStudentModel = {
  id: '00000000-0000-4000-8000-000000000901',
  scopeKey: 'container:ux',
  label: '轴速参考—航速 · 第3步',
  channel: 'shaft-reference-to-speed',
  createdAtMs: 1000,
  serverId: null,
  contentHash: null,
  payload: {
    experimentKey: 'container',
    lineageKey: 'shaft-reference-to-speed@8',
    structure: { kind: 'fopdt', k: 0.095, t_s: 160, delay_s: 3 },
    ioContract: { inputChannel: 'ShaftReference0', outputChannel: 'SpeedLog', inputUnit: 'r/min', outputUnit: 'm/s' },
    operatingPoint: { speedMps: 8, inputOrigin: 85, loadingRatio: 0.6 },
    identification: { algorithm: 'student-model-fopdt', settings: {}, identifiedOk: true, residualRms: 0.004 },
    trainingRuns: [{ runRef: '00000000-0000-4000-8000-000000000902', startS: 20, endS: 590 }],
    validationRuns: [],
    sampleDt: 0.2,
  },
};

function makeRunSummary(vessel: 'cruise-adora' | 'container-msc', stepSequence: number, lastTimeS = 600): VesselRunSummary {
  return {
    id: `run-${vessel}-${stepSequence}`,
    scopeKey: 'ux:scope',
    courseVersion: '3.0.0',
    stepSequence,
    createdAtMs: 1000,
    lastTimeS,
    stoppedAtMs: 2000,
    durationS: lastTimeS,
    configuration: { vessel, parameterVersion: 'v1', loadingRatio: 0.6, initialWaterSpeedMps: 8 },
    initialInput: {
      controlMode: 'manual',
      pid: { kp: 0, ki: 0, kd: 0 },
      targetHeadingDeg: 0,
      feedback: 'measurement',
      actuators: { shafts: [], surfaces: [] },
    },
    stopReason: 'duration',
    sampleCount: 100,
  };
}

function makeContainerController(overrides?: {
  seq?: number;
  settings?: ContainerCourseSettings;
  readings?: Record<string, string>;
  running?: boolean;
  completed?: boolean;
}): VesselExperimentController<ContainerCourseSettings> {
  const seq = overrides?.seq ?? 9;
  const settings = overrides?.settings ?? containerCourseDefaultSettings(seq);
  return {
    activeSeq: seq,
    viewSeq: seq,
    busy: false,
    readings: overrides?.readings ?? {},
    notifyFeedback: vi.fn(),
    course: {
      ready: true,
      recoveryFailed: false,
      running: overrides?.running ?? false,
      completed: overrides?.completed ?? false,
      settings,
      setSettings: vi.fn(),
      setDesignModelId: vi.fn(),
      designModelId: '',
      plannedRunId: '00000000-0000-4000-8000-000000000909',
      models: [baseSpeedModel],
      runs: [],
      comparisons: [],
      read: () => null,
      start: vi.fn(async () => undefined),
      pause: vi.fn(async () => undefined),
      reset: vi.fn(async () => undefined),
      finish: vi.fn(async () => undefined),
      freezePrediction: vi.fn(async () => undefined),
    },
  } as unknown as VesselExperimentController<ContainerCourseSettings>;
}

describe('simulation UX enhancements extracted from local QA stash', () => {
  it('useFastComputeMode 在可见标签页连续 3 窗低倍速仅提示一次，隐藏时暂停采样，停止时清空实测倍速', () => {
    const notify = vi.fn();
    let api!: ReturnType<typeof useFastComputeMode>;
    function Harness({ running, activeSeq }: { running: boolean; activeSeq: number }) {
      api = useFastComputeMode({ running, activeSeq, speedScale: 8, notifyFeedback: notify });
      return (
        <div>
          <span data-fast>{String(api.fastComputeMode)}</span>
          <span data-actual>{api.actualSpeedScale === null ? 'null' : api.actualSpeedScale.toFixed(2)}</span>
        </div>
      );
    }

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    roots.push({ root, host });

    const visSpy = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => { root.render(<Harness running activeSeq={5} />); });

    act(() => {
      api.recordSimProgress(0, 0);
      api.recordSimProgress(1000, 0.5);
      api.recordSimProgress(2000, 1.0);
      api.recordSimProgress(3000, 1.5);
    });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0]![0]).toContain('极速计算');
    expect(host.querySelector('[data-actual]')?.textContent).toBe('0.50');

    // Same step should not spam duplicate hints.
    act(() => {
      api.recordSimProgress(4000, 2.0);
      api.recordSimProgress(5000, 2.5);
      api.recordSimProgress(6000, 3.0);
    });
    expect(notify).toHaveBeenCalledTimes(1);

    // Hidden tab skips sampling and resets streak.
    visSpy.mockReturnValue('hidden');
    act(() => { root.render(<Harness running activeSeq={6} />); });
    act(() => {
      api.recordSimProgress(7000, 3.1);
      api.recordSimProgress(8000, 3.2);
      api.recordSimProgress(9000, 3.3);
      api.recordSimProgress(10000, 3.4);
    });
    expect(notify).toHaveBeenCalledTimes(1);

    // Switching speedScale/fastComputeMode clears baseline and prevents mixed-window false alarms.
    visSpy.mockReturnValue('visible');
    act(() => { root.render(<Harness running activeSeq={7} />); });
    act(() => {
      api.recordSimProgress(11000, 3.5);
      api.recordSimProgress(12000, 4.0);
      api.recordSimProgress(13000, 4.5);
    });
    expect(notify).toHaveBeenCalledTimes(1);
    act(() => { api.toggleFastComputeMode(); });
    expect(host.querySelector('[data-fast]')?.textContent).toBe('true');
    expect(host.querySelector('[data-actual]')?.textContent).toBe('null');
    act(() => {
      api.recordSimProgress(14000, 4.6);
      api.recordSimProgress(15000, 4.7);
    });
    act(() => { api.toggleFastComputeMode(); });
    expect(host.querySelector('[data-actual]')?.textContent).toBe('null');
    act(() => {
      api.recordSimProgress(16000, 4.8);
      api.recordSimProgress(17000, 5.2);
    });
    expect(notify).toHaveBeenCalledTimes(1);

    // Stop clears actualSpeedScale.
    act(() => { root.render(<Harness running={false} activeSeq={7} />); });
    expect(host.querySelector('[data-actual]')?.textContent).toBe('null');
  });

  it('隔离非正增益或非正时间常数航速 FOPDT 模型并在集装箱控制页保持一致校验', () => {
    const negModel: FrozenVesselStudentModel = {
      ...baseSpeedModel,
      id: '00000000-0000-4000-8000-000000000911',
      payload: {
        ...baseSpeedModel.payload,
        operatingPoint: { ...baseSpeedModel.payload.operatingPoint, loadingRatio: 0.9, speedMps: 8 },
        structure: { kind: 'fopdt', k: -0.0495, t_s: 195, delay_s: 3 },
      },
    };
    const zeroTauModel: FrozenVesselStudentModel = {
      ...baseSpeedModel,
      id: '00000000-0000-4000-8000-000000000912',
      payload: {
        ...baseSpeedModel.payload,
        operatingPoint: { ...baseSpeedModel.payload.operatingPoint, loadingRatio: 0.2, speedMps: 8 },
        structure: { kind: 'fopdt', k: 0.08, t_s: 0, delay_s: 2 },
      },
    };
    const nanTauModel: FrozenVesselStudentModel = {
      ...baseSpeedModel,
      id: '00000000-0000-4000-8000-000000000913',
      payload: {
        ...baseSpeedModel.payload,
        operatingPoint: { ...baseSpeedModel.payload.operatingPoint, loadingRatio: 0.9, speedMps: 10 },
        structure: { kind: 'fopdt', k: 0.08, t_s: Number.NaN, delay_s: 2 },
      },
    };
    expect(isAbnormalStudentModel(negModel)).toBe(true);
    expect(isAbnormalStudentModel(zeroTauModel)).toBe(true);
    expect(isAbnormalStudentModel(nanTauModel)).toBe(true);
    expect(isAbnormalStudentModel(baseSpeedModel)).toBe(false);
    expect(isUsableContainerSpeedModel(zeroTauModel)).toBe(false);
    expect(isUsableContainerSpeedModel(nanTauModel)).toBe(false);
    expect(hasValidContainerModelBank([zeroTauModel.id, baseSpeedModel.id, nanTauModel.id], [zeroTauModel, baseSpeedModel, nanTauModel])).toBe(false);

    const { activeModels, archivedModels } = partitionFrozenModels([negModel, zeroTauModel, baseSpeedModel]);
    expect(activeModels.map((m) => m.id)).toEqual([baseSpeedModel.id]);
    expect(archivedModels).toHaveLength(2);
    expect(archivedModels[0]!.reasonLabel).toBe('功率饱和或非线性致非正增益（已自动隔离）');
    expect(archivedModels[1]!.reasonLabel).toBe('时间常数非正或异常（已自动隔离）');

    const ctrl = makeContainerController({
      seq: 9,
      settings: {
        ...containerCourseDefaultSettings(9),
        modelIds: [zeroTauModel.id, baseSpeedModel.id, negModel.id],
      },
    });
    (ctrl.course as unknown as { models: FrozenVesselStudentModel[] }).models = [zeroTauModel, baseSpeedModel, negModel];
    const hostWarn = mount(<ContainerCourseControls session={ctrl} timeS={0} />);
    expect(hostWarn.textContent).toContain('非正时间常数');
  });

  it('按主要工况生成清晰标签，区分天鲸双绞车通道并将内部枚举转为中文', () => {
    const dupA: FrozenVesselStudentModel = { ...baseSpeedModel, id: 'm-a' };
    const dupB: FrozenVesselStudentModel = { ...baseSpeedModel, id: 'm-b', createdAtMs: 2000 };
    const unique: FrozenVesselStudentModel = {
      ...baseSpeedModel,
      id: 'm-c',
      label: '轴速参考—航速 · 第5步',
      payload: {
        ...baseSpeedModel.payload,
        operatingPoint: { ...baseSpeedModel.payload.operatingPoint, loadingRatio: 0.2, speedMps: 8 },
      },
    };
    const dredgerActual: FrozenVesselStudentModel = {
      ...baseSpeedModel,
      id: 'd-actual',
      label: '实际绞车速度—横移速度 · 第5步',
      channel: 'winch-speed-to-sway',
      payload: {
        ...baseSpeedModel.payload,
        experimentKey: 'dredger',
        operatingPoint: { dredgerSoil: 'sand', dredgerMode: 'cut_swing', speedMps: 0 },
      },
    };
    const dredgerRef: FrozenVesselStudentModel = {
      ...dredgerActual,
      id: 'd-ref',
      label: '绞车指令—横移速度 · 第5步',
      channel: 'winch-reference-to-sway',
    };
    const dredgerUnknown: FrozenVesselStudentModel = {
      ...dredgerActual,
      id: 'd-unk',
      payload: {
        ...dredgerActual.payload,
        operatingPoint: { dredgerSoil: 'silt_custom', dredgerMode: 'legacy_enum_xyz', speedMps: 0 },
      },
    };
    expect(formatStudentModelOperatingLabel(baseSpeedModel)).toBe('装载 0.60 · 8.0 m/s（第3步）');
    expect(formatContainerModelTag(baseSpeedModel)).toBe('装载 0.60 · 8.0 m/s（第3步）');
    expect(formatContainerModelTag(undefined)).toBe('未选择');

    const map = formatStudentModelOptionLabels([dupA, dupB, unique, dredgerActual, dredgerRef]);
    expect(map.get('m-a')).toBe('装载 0.60 · 8.0 m/s（第3步） · 版本1');
    expect(map.get('m-b')).toBe('装载 0.60 · 8.0 m/s（第3步） · 版本2');
    expect(map.get('m-c')).toBe('装载 0.20 · 8.0 m/s（第5步）');
    expect(map.get('d-actual')).toBe('实际绞车速度—横移速度 · 砂土/横移切削（第5步）');
    expect(map.get('d-ref')).toBe('绞车指令—横移速度 · 砂土/横移切削（第5步）');
    expect(formatStudentModelOperatingLabel(dredgerUnknown)).toBe('实际绞车速度—横移速度 · 其他土层/未知工况（第5步）');
  });

  it('180s 故障拐点检测跳过 SpeedLog 非线性漂移但仍检测舵角/转艏通道拐点', () => {
    const timeS = [0, 60, 120, 170, 185, 220, 320, 420];
    const actual = [8, 8, 8, 8, 8.2, 8.8, 9.2, 9.3];
    const predicted = [8, 8, 8, 8, 8, 8, 8, 8];

    const speedCmp = {
      id: 'cmp-speed',
      outputChannel: 'SpeedLog',
      timeS,
      actual,
      predicted,
      metrics: { rmse: 0.7 },
    } as unknown as VesselModelComparison;
    const speedDiag = computeResidualDiagnostics({
      timeS,
      actual,
      predicted,
      outputChannel: 'SpeedLog',
      outputUnit: 'm/s',
    });
    expect(
      detectComparisonAnomalies({
        comparison: speedCmp,
        actual,
        predicted,
        diagnostics: speedDiag,
        unit: 'm/s',
        channelLabel: '对水航速',
      }).some((a) => a.kind === 'fault_inflection_180s'),
    ).toBe(false);

    const yawCmp = {
      id: 'cmp-yaw',
      outputChannel: 'YawRate',
      timeS,
      actual: [0.5, 0.5, 0.5, 0.5, 1.8, 2.2, 2.0, 1.9],
      predicted: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
      metrics: { rmse: 1.0 },
    } as unknown as VesselModelComparison;
    const yawDiag = computeResidualDiagnostics({
      timeS,
      actual: yawCmp.actual,
      predicted: yawCmp.predicted,
      outputChannel: 'YawRate',
      outputUnit: '°/s',
    });
    expect(
      detectComparisonAnomalies({
        comparison: yawCmp,
        actual: yawCmp.actual,
        predicted: yawCmp.predicted,
        diagnostics: yawDiag,
        unit: '°/s',
        channelLabel: '转艏速率',
      }).some((a) => a.kind === 'fault_inflection_180s'),
    ).toBe(true);
  });

  it('defaultWindowForRun 在 independent_closed_loop 下固定 0 s 起点且保留邮轮默认窗口', () => {
    const cruise5 = makeRunSummary('cruise-adora', 5, 600);
    expect(defaultWindowForRun(cruise5, 'independent_closed_loop')).toEqual({ startS: 0, endS: 600 });
    expect(defaultWindowForRun(cruise5, 'command_to_output')).toEqual({ startS: 120, endS: 600 });
    expect(defaultWindowForRun(cruise5)).toEqual({ startS: 120, endS: 600 });
  });

  it('StepPredictionStage 批量原子写回并仅在锁定且选中后展示 opt.detail', () => {
    const onChange = vi.fn();
    const onChangeBatch = vi.fn();
    const spec: StepPredictionSpec = {
      kind: 'choice',
      prompt: '请选择预期响应趋势',
      options: [
        { value: 'a', label: '选项 A', detail: '锁定后才显示的解析 A' },
        { value: 'b', label: '选项 B', detail: '锁定后才显示的解析 B' },
      ],
    };

    const unlocked = mount(
      <StepPredictionStage
        spec={spec}
        stepSeq={8}
        stepTitle="测试"
        readings={{}}
        samples={[]}
        runs={[]}
        locked={false}
        onChange={onChange}
        onChangeBatch={onChangeBatch}
      />,
    );
    expect(unlocked.textContent).not.toContain('锁定后才显示的解析');
    const firstBtn = unlocked.querySelectorAll('button')[0]!;
    act(() => { firstBtn.click(); });
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeBatch).toHaveBeenCalledTimes(1);
    expect(onChangeBatch.mock.calls[0]![0]).toMatchObject({ predictionChoice: 'a' });
    expect(String(onChangeBatch.mock.calls[0]![0].prediction)).toContain('选项 A');

    const lockedHost = mount(
      <StepPredictionStage
        spec={spec}
        stepSeq={8}
        stepTitle="测试"
        readings={{ predictionChoice: 'a' }}
        samples={[]}
        runs={[]}
        locked
        onChange={onChange}
        onChangeBatch={onChangeBatch}
      />,
    );
    expect(lockedHost.textContent).toContain('锁定后才显示的解析 A');
    expect(lockedHost.textContent).not.toContain('锁定后才显示的解析 B');
  });

  it('StepPredictionStage 忽略跨步骤的迟到草图识别回调', () => {
    lastSketchRecognized = null;
    const onChangeBatch = vi.fn();
    const spec3: StepPredictionSpec = {
      kind: 'text',
      prompt: '第 3 步手绘',
      sketch: {
        mode: 'prediction',
        plotId: 'time-response',
        label: '草图',
        hint: '画曲线',
        promptFocus: '预测响应趋势',
        lockPlotId: true,
      },
    };
    const spec4: StepPredictionSpec = {
      kind: 'choice',
      prompt: '第 4 步单选',
      options: [{ value: 'exact_match_zero_error', label: '完全重合' }],
    };

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    roots.push({ root, host });

    act(() => {
      root.render(
        <StepPredictionStage
          spec={spec3}
          stepSeq={3}
          stepTitle="第3步"
          originId="orig-a"
          readings={{}}
          samples={[]}
          runs={[]}
          locked={false}
          onChange={vi.fn()}
          onChangeBatch={onChangeBatch}
        />,
      );
    });
    const staleCb = lastSketchRecognized!;
    expect(staleCb).toBeTypeOf('function');

    act(() => {
      root.render(
        <StepPredictionStage
          spec={spec4}
          stepSeq={4}
          stepTitle="第4步"
          originId="orig-a"
          readings={{ predictionChoice: 'exact_match_zero_error' }}
          samples={[]}
          runs={[]}
          locked={false}
          onChange={vi.fn()}
          onChangeBatch={onChangeBatch}
        />,
      );
    });
    act(() => {
      staleCb({ sketchKind: 'rising', sketchBlank: false, sketchEvaluation: '迟到评语' });
    });
    expect(onChangeBatch).not.toHaveBeenCalled();
  });

  it('ContainerCourseControls 按预测题型显示提示、锁定开关原因，且保留 6/10 m/s 工况', () => {
    const host2 = mount(<ContainerCourseControls session={makeContainerController({ seq: 2, readings: {} })} timeS={0} />);
    expect(host2.querySelector('[data-missing-prediction-hint]')?.textContent).toContain('确认以上排序作为预估');

    const host9 = mount(<ContainerCourseControls session={makeContainerController({ seq: 9, readings: {} })} timeS={0} />);
    expect(host9.querySelector('[data-missing-prediction-hint]')?.textContent).toContain('选中预估结论');

    const host9Locked = mount(<ContainerCourseControls session={makeContainerController({ seq: 9, running: true })} timeS={20} />);
    expect(host9Locked.querySelector('[data-toggle-locked-reason="schedulingEnabled"]')?.textContent).toContain('运行中已锁定');

    const host6 = mount(<ContainerCourseControls session={makeContainerController({ seq: 6, readings: { prediction: 'ok' } })} timeS={0} />);
    expect(host6.querySelector('[data-missing-prediction-hint]')).toBeNull();
    const opts6 = [...host6.querySelectorAll('select[aria-label="初始航速 / m/s"] option')].map((o) => o.textContent ?? '');
    expect(opts6.join(' ')).toContain('6 m/s');
    expect(opts6.join(' ')).toContain('10 m/s');
  });
});
