/**
 * @vitest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { recognizeSketch } from '@/features/ilab/sketch-recognition';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import { CONTAINER_STEP_SPECS } from '../experiments/container-step-specs';
import { partitionFrozenModels } from '../experiments/artifact-hygiene';
import { ContainerCourseControls } from '../experiments/container-course-controls';
import { computeResidualDiagnostics } from '../experiments/mismatch-diagnostics';
import type { FrozenVesselStudentModel, VesselModelComparison } from '../experiments/student-analysis';
import { studentModelFormula, studentModelGainUnit } from '../experiments/student-model-presentation';
import { validateIdentifiedModelForCourse } from '../experiments/vessel-workbench-policy';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';
import { containerCourseDefaultSettings, type ContainerCourseSettings } from '../experiments/container-course';
import { StepObservationStage, StepPredictionStage, buildArtifactPreview } from '../simulations/vessel-step-structured-fields';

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

const containerFopdtModel: FrozenVesselStudentModel = {
  id: '00000000-0000-4000-8000-000000000701',
  scopeKey: 'container:qa',
  label: '轴速参考—航速 · 第3步',
  channel: 'shaft-reference-to-speed',
  createdAtMs: 1000,
  serverId: null,
  contentHash: null,
  payload: {
    experimentKey: 'container',
    lineageKey: 'shaft-reference-to-speed@8',
    structure: { kind: 'fopdt', k: 0.1016, t_s: 185.3, delay_s: 4.2 },
    ioContract: { inputChannel: 'ShaftReference0', outputChannel: 'SpeedLog', inputUnit: 'r/min', outputUnit: 'm/s' },
    operatingPoint: { speedMps: 8, inputOrigin: 85, loadingRatio: 0.6 },
    identification: { algorithm: 'student-model-fopdt', settings: {}, identifiedOk: true, residualRms: 0.004 },
    trainingRuns: [{ runRef: '00000000-0000-4000-8000-000000000702', startS: 20, endS: 590 }],
    validationRuns: [],
    sampleDt: 0.2,
  },
};

function makeStep2Run(id: string, loadingRatio: number): VesselRunSummary {
  return {
    id,
    scopeKey: 'container:qa',
    courseKey: 'container',
    courseVersion: '3.0.0',
    stepSequence: 2,
    prediction: '排序预估',
    createdAtMs: 1000,
    lastTimeS: 20,
    stoppedAtMs: 2000,
    durationS: 20,
    configuration: {
      vessel: 'container-msc',
      parameterVersion: 'research-nominal-v3',
      loadingRatio,
      initialWaterSpeedMps: 8,
    },
    initialInput: {},
    parameterHash: `hash-${id}`,
    runtimeVersion: '1.1.0',
    stopReason: 'duration',
    failure: null,
    sampleCount: 101,
    changesCount: 0,
  };
}

function makeController(overrides?: {
  seq?: number;
  settings?: ContainerCourseSettings;
  ready?: boolean;
  running?: boolean;
  completed?: boolean;
  busy?: boolean;
  runs?: VesselRunSummary[];
  models?: FrozenVesselStudentModel[];
  resetSpy?: () => Promise<void>;
}): VesselExperimentController<ContainerCourseSettings> {
  const settings = overrides?.settings ?? containerCourseDefaultSettings(overrides?.seq ?? 2);
  const runs = overrides?.runs ?? [];
  const models = overrides?.models ?? [];
  return {
    activeSeq: overrides?.seq ?? 2,
    viewSeq: overrides?.seq ?? 2,
    busy: overrides?.busy ?? false,
    notifyFeedback: vi.fn(),
    course: {
      ready: overrides?.ready ?? true,
      recoveryFailed: false,
      running: overrides?.running ?? false,
      completed: overrides?.completed ?? false,
      settings,
      setSettings: vi.fn(),
      setDesignModelId: vi.fn(),
      designModelId: '',
      plannedRunId: '00000000-0000-4000-8000-000000000799',
      models,
      runs,
      comparisons: [],
      read: () => null,
      start: vi.fn(async () => undefined),
      pause: vi.fn(async () => undefined),
      reset: overrides?.resetSpy ?? vi.fn(async () => undefined),
    },
  } as unknown as VesselExperimentController<ContainerCourseSettings>;
}

describe('MSC (集装箱船) QA 第 2/3/5 步反馈修复验证', () => {
  it('第 2 步排序题需手动确认，第 12 步预测明确功率约束', () => {
    const step2Items = CONTAINER_STEP_SPECS[2].predictionSpec.rankItems ?? [];
    expect(step2Items.map((item) => item.slice(0, 3))).not.toEqual(['0.2', '0.6', '0.9']);
    expect(step2Items.join(' ')).not.toMatch(/最小|最大|居于中间/);

    expect(CONTAINER_STEP_SPECS[12].predictionSpec.kind).toBe('choice');
    expect(CONTAINER_STEP_SPECS[12].predictionSpec.options?.[0]?.label).toContain('功率饱和');

    const onChange = vi.fn();
    const host = mount(
      <StepPredictionStage
        stepSeq={2}
        spec={CONTAINER_STEP_SPECS[2].predictionSpec}
        readings={{}}
        runs={[]}
        samples={[]}
        locked={false}
        onChange={onChange}
      />,
    );
    expect(host.textContent).toContain('选项初始顺序已打乱');
    expect(host.textContent).toContain('确认以上排序作为预估');
    expect(onChange).not.toHaveBeenCalled();

    const confirmBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('确认以上排序作为预估'),
    );
    expect(confirmBtn).toBeTruthy();
    act(() => {
      confirmBtn!.click();
    });
    expect(onChange).toHaveBeenCalledWith('predictionRank', expect.stringContaining('>'));
  });

  it('第 2 步控制区展示 GM 从 18.7 m 到 2.0 m 再到 1.16 m 的物理解释', () => {
    const html = renderToStaticMarkup(
      <ContainerCourseControls session={makeController({ seq: 2 })} timeS={0} />,
    );
    expect(html).toContain('横稳心高（GM）变化机理说明');
    expect(html).toContain('GM = KB + BM − KG');
    expect(html).toContain('18.7 m');
    expect(html).toContain('2.0 m');
    expect(html).toContain('1.16 m');
    expect(html).toContain('压载水');
  });

  it('第 2 步重置中及完成后提供明确锁定原因和防误重跑 0.2 提示', async () => {
    let resolveReset!: () => void;
    const resetSpy = vi.fn(
      () => new Promise<void>((resolve) => {
        resolveReset = resolve;
      }),
    );
    const controller = makeController({
      seq: 2,
      runs: [makeStep2Run('run-02', 0.2)],
      resetSpy,
    });
    const host = mount(<ContainerCourseControls session={controller} timeS={0} />);

    // 初始状态：0.2 已完成，尚缺 0.6、0.9
    expect(host.querySelector('[data-step2-repeat-warning]')?.textContent).toContain('尚缺 0.6、0.9');

    // 点击「重置」：显示「重置中…」并提示装载率下拉框被锁定原因
    const resetBtn = Array.from(host.querySelectorAll('button')).find((b) => b.textContent === '重置');
    expect(resetBtn).toBeTruthy();
    act(() => {
      resetBtn!.click();
    });
    expect(resetSpy).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-resetting-hint]')?.textContent).toContain('正在重置并重建仿真初态');
    expect(host.querySelector('[data-select-locked-reason="loadingRatio"]')?.textContent).toContain('正在重置并重建仿真初态');
    const selectDuringReset = host.querySelector('select[aria-label="装载率"]') as HTMLSelectElement | null;
    expect(selectDuringReset?.disabled).toBe(true);

    // 结束重置：解锁且保留提示
    await act(async () => {
      resolveReset();
      await Promise.resolve();
    });
    expect(host.querySelector('[data-resetting-hint]')).toBeNull();
    expect((host.querySelector('select[aria-label="装载率"]') as HTMLSelectElement | null)?.disabled).toBe(false);
  });

  it('第 3 步识图提示词明确初态虚线≠目标末态、t=30s≠趋平时刻，且禁止自相矛盾', async () => {
    const step3Sketch = CONTAINER_STEP_SPECS[3].predictionSpec.sketch!;
    expect(step3Sketch.promptFocus).toContain('高于 8.0 m/s');
    expect(step3Sketch.promptFocus).toContain('不可在 30 s 处立刻趋平');
    expect(step3Sketch.hint).toContain('高于 8.0 m/s 的新稳态');
    expect(step3Sketch.hint).toContain('持续爬升');

    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      usage: { prompt_tokens: 100, completion_tokens: 50 },
      choices: [{
        message: {
          content: JSON.stringify({
            plotKind: 'time-response',
            blank: false,
            evaluation: '曲线在 t=30s 后随惯性单调爬升并高于初值 8.0 m/s。',
            featureChecks: ['0–30 s 保持初态 8.0 m/s 水平段', '30–600 s 持续缓慢爬升高于初值'],
            socraticHint: '思考船体纵向惯性时间常数 T 如何决定 600 s 内上升陡缓？',
          }),
        },
      }],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    await recognizeSketch({
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk',
      context: {
        mode: 'prediction',
        plotId: 'time-response',
        vesselTitle: '集装箱船',
        stepSeq: 3,
        promptFocus: step3Sketch.promptFocus,
      },
      fetcher: fetcher as unknown as typeof fetch,
      env: { AI_API_KEY: 'test-key' } as unknown as NodeJS.ProcessEnv,
    });

    const body = JSON.parse(String((fetcher.mock.calls[0]?.[1] as RequestInit | undefined)?.body ?? '{}')) as {
      messages: Array<{ content: Array<{ text?: string }> }>;
    };
    const promptText = body.messages[0]?.content[0]?.text ?? '';
    expect(promptText).toContain('严禁要求终点「接近初值」');
    expect(promptText).toContain('严禁误判为「xx 秒后趋平或达到稳态」');
    expect(promptText).toContain('严禁自相矛盾');
  });

  it('第 3 步与全链路辨识增益 K 均带清晰物理单位并保持无 ioContract 兼容', () => {
    expect(studentModelGainUnit({ inputUnit: 'r/min', outputUnit: 'm/s' })).toBe('(m/s)/(r/min)');
    expect(studentModelGainUnit({ inputUnit: '°', outputUnit: '°/s' })).toBe('(°/s)/°');
    expect(studentModelGainUnit({ inputUnit: 'm/s', outputUnit: 'm/s' })).toBe('无量纲');

    const withUnit = studentModelFormula(
      containerFopdtModel.payload.structure,
      containerFopdtModel.payload.ioContract,
    );
    expect(withUnit).toContain('0.1016');
    expect(withUnit).toContain('（K 单位：(m/s)/(r/min)）');

    const withoutUnit = studentModelFormula(containerFopdtModel.payload.structure);
    expect(withoutUnit).toBe('G(s) = 0.1016 exp(−4.2s) / (185.3s + 1)');

    const preview = buildArtifactPreview('model', [containerFopdtModel], [], []);
    expect(preview).toContain('（K 单位：(m/s)/(r/min)）');

    expect(CONTAINER_STEP_SPECS[5].observationSpec.slots?.[0]?.metrics.find((m) => m.key === 'model_k')?.unit).toBe('(m/s)/(r/min)');
  });

  it('第 5 步预测题改为非单调物理解释选择题，且操作与工况文本提示 65 MW 功率墙与 −5% 推荐阶跃', () => {
    const spec5 = CONTAINER_STEP_SPECS[5];
    expect(spec5.predictionSpec.kind).toBe('choice');
    expect(spec5.predictionSpec.prompt).toContain('T');
    expect(spec5.predictionSpec.prompt).toMatch(/0\.2.*0\.6.*0\.9/);
    expect(spec5.predictionSpec.options?.[0]?.label).toMatch(/0\.9 重载质量剧增.*非/);
    expect(spec5.conditionText).toContain('65 MW');
    expect(spec5.conditionText).toContain('−5%');
    expect(spec5.actionSteps.join(' ')).toContain('65 MW');
    expect(spec5.actionSteps.join(' ')).toContain('−5%');
  });

  it('partitionFrozenModels 同时保留第 3 步 0.6 与第 5 步 0.2/0.9 冻结模型（同为 8 m/s 不再互相覆盖）', () => {
    const model06: FrozenVesselStudentModel = {
      ...containerFopdtModel,
      id: '00000000-0000-4000-8000-000000000751',
      createdAtMs: 1000,
    };
    const model02: FrozenVesselStudentModel = {
      ...containerFopdtModel,
      id: '00000000-0000-4000-8000-000000000752',
      label: '轴速参考—航速 · 0.2轻载',
      createdAtMs: 2000,
      payload: {
        ...containerFopdtModel.payload,
        operatingPoint: { ...containerFopdtModel.payload.operatingPoint, loadingRatio: 0.2, speedMps: 8 },
      },
    };
    const model09: FrozenVesselStudentModel = {
      ...containerFopdtModel,
      id: '00000000-0000-4000-8000-000000000753',
      label: '轴速参考—航速 · 0.9重载',
      createdAtMs: 3000,
      payload: {
        ...containerFopdtModel.payload,
        operatingPoint: { ...containerFopdtModel.payload.operatingPoint, loadingRatio: 0.9, speedMps: 8 },
      },
    };

    const { activeModels, archivedModels } = partitionFrozenModels([model06, model02, model09]);
    expect(archivedModels).toEqual([]);
    expect(activeModels.map((m) => m.id)).toEqual([model06.id, model02.id, model09.id]);
  });

  it('computeResidualDiagnostics 在 SpeedLog / m/s 频道出现 t >= 180 s 超限时不再泛化提示排查执行器故障/饱和削顶', () => {
    const diagnostics = computeResidualDiagnostics({
      timeS: [0, 60, 180, 240, 300],
      actual: [8.0, 8.1, 7.9, 7.6, 7.4],
      predicted: [8.0, 8.1, 8.6, 8.7, 8.8],
      outputUnit: 'm/s',
      outputChannel: 'SpeedLog',
      rmseThreshold: 0.35,
      pointThreshold: 0.6,
    });
    expect(diagnostics.isExceeded).toBe(true);
    expect(diagnostics.intervals.length).toBeGreaterThan(0);
    expect(diagnostics.reasonHint).not.toContain('排查执行器故障/饱和削顶');
  });

  it('ContainerCourseControls 第 5 步切至 0.9 重载自动推荐 −5%，并在 0.9 +5% 时给出功率墙告警', () => {
    const setSettingsSpy = vi.fn();
    const baseStep5Settings: ContainerCourseSettings = {
      ...containerCourseDefaultSettings(5),
      loadingRatio: 0.2,
      excitationPercent: 5,
    };
    const ctrl = makeController({ seq: 5, settings: baseStep5Settings });
    ctrl.course.setSettings = setSettingsSpy;

    const host = mount(<ContainerCourseControls session={ctrl} timeS={0} />);
    expect(host.querySelector('[data-step5-power-wall-hint]')).not.toBeNull();
    expect(host.querySelector('[data-step5-positive-step-warning]')).toBeNull();

    const loadingSelect = host.querySelector('select[aria-label="装载率"]') as HTMLSelectElement | null;
    expect(loadingSelect).not.toBeNull();
    act(() => {
      loadingSelect!.value = '0.9';
      loadingSelect!.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(setSettingsSpy).toHaveBeenCalledTimes(1);
    const updater = setSettingsSpy.mock.calls[0][0] as (prev: ContainerCourseSettings) => ContainerCourseSettings;
    const nextSettings = updater(baseStep5Settings);
    expect(nextSettings.loadingRatio).toBe(0.9);
    expect(nextSettings.excitationPercent).toBe(-5);

    const hostWarn = mount(
      <ContainerCourseControls
        session={makeController({ seq: 5, settings: { ...baseStep5Settings, loadingRatio: 0.9, excitationPercent: 5 } })}
        timeS={0}
      />,
    );
    expect(hostWarn.querySelector('[data-step5-positive-step-warning]')?.textContent).toContain('65 MW');
  });

  it('validateIdentifiedModelForCourse 对第 5 步负增益 k <= 0 给出 danger 级别 65 MW 与 −5% 提示', () => {
    const negativeKModel: FrozenVesselStudentModel = {
      ...containerFopdtModel,
      id: '00000000-0000-4000-8000-000000000754',
      payload: {
        ...containerFopdtModel.payload,
        operatingPoint: { ...containerFopdtModel.payload.operatingPoint, loadingRatio: 0.9, speedMps: 8 },
        structure: { kind: 'fopdt', k: -0.049, t_s: 201.4, delay_s: 0 },
      },
    };
    const issue = validateIdentifiedModelForCourse('container', 5, negativeKModel);
    expect(issue?.tone).toBe('danger');
    expect(issue?.message).toContain('65 MW');
    expect(issue?.message).toContain('−5%');
  });
});

describe('MSC 第 11 至 14 步真实读取与状态', () => {
  const run = (id: string, stepSequence: number, createdAtMs: number,
    plan: [number, number, number, number], stopReason: 'arrival' | 'time_limit', loadingRatio = .6): VesselRunSummary => {
    const base = makeStep2Run(id, loadingRatio);
    return { ...base, stepSequence, createdAtMs, stopReason, lastTimeS: stopReason === 'arrival' ? 800 : 1200,
      configuration: { ...base.configuration, containerVoyage: { segmentSpeedsMps: plan } } };
  };

  it('第 12 步按互异计划采集各自曲线，同方案重跑不抢占第二槽，手填保留斜线', async () => {
    const a = run('a', 12, 1, [7.3, 7.3, 7.3, 7.8], 'arrival');
    const b = run('b', 12, 3, [6.5, 8, 8, 7.8], 'arrival');
    const resolve = vi.fn(async (id: string) => [{ time: 800, values: { fuel: id === 'b' ? 1957 : 1819, speed: 7.8 } }]);
    const patches = vi.fn();
    const host = mount(<StepObservationStage stepSeq={12} spec={CONTAINER_STEP_SPECS[12]!.observationSpec}
      readings={{}} samples={[]} runs={[a, { ...a, id: 'a-repeat', createdAtMs: 2 }, b]}
      models={[]} comparisons={[]} onChange={vi.fn()} onChangeBatch={patches} resolveRunSamples={resolve} />);
    const extract = [...host.querySelectorAll('button')].filter((button) => button.textContent?.includes('一键提取'));
    expect(extract).toHaveLength(2);
    await act(async () => { extract[0]!.click(); });
    await act(async () => { extract[1]!.click(); });
    expect(resolve.mock.calls.map(([id]) => id)).toEqual(['a-repeat', 'b']);
    expect(patches).toHaveBeenCalledWith(expect.objectContaining({ obs_slot_plan_a_plan: '7.3 / 7.3 / 7.3 / 7.8', obs_slot_plan_a_fuel: '1819.0' }));
    expect(patches).toHaveBeenCalledWith(expect.objectContaining({ obs_slot_plan_b_plan: '6.5 / 8.0 / 8.0 / 7.8', obs_slot_plan_b_fuel: '1957.0' }));
    const field = host.querySelector<HTMLInputElement>('input[aria-label="计划一 四段航速"]')!;
    expect(field.inputMode).toBe('');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, '8.0 / 8.0 / 8.0 / 8.0');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(patches).toHaveBeenLastCalledWith(expect.objectContaining({ obs_slot_plan_a_plan: '8.0 / 8.0 / 8.0 / 8.0' }));
  });

  it('第 14 步未到达与横偏绝对值分别记录，时间上限不会填成 ETA', async () => {
    const heavy = run('heavy', 14, 2, [8, 8, 8, 8], 'time_limit', .9);
    const writes = vi.fn();
    const host = mount(<StepObservationStage stepSeq={14} spec={CONTAINER_STEP_SPECS[14]!.observationSpec}
      readings={{}} samples={[]} runs={[heavy]} models={[]} comparisons={[]} onChange={vi.fn()}
      onChangeBatch={writes} resolveRunSamples={async () => [{ time: 1200, values: { east: -67.93, fuel: 4069.5 } }]} />);
    expect(host.textContent).toContain('未到达 · 1200.0s');
    const buttons = [...host.querySelectorAll('button')].filter((button) => button.textContent?.includes('一键提取'));
    expect(buttons[0]?.disabled).toBe(true);
    await act(async () => { buttons[1]!.click(); });
    expect(writes).toHaveBeenCalledWith(expect.objectContaining({ obs_slot_wind_09_eta: '未到达', obs_slot_wind_09_cross_track: '67.93' }));
  });

  it('第 11 步引用保存后的预测，区分理论 ETA、燃油、目标和模型预测窗末速', () => {
    const voyage = run('voyage', 11, 2, [8, 8, 8, 8], 'arrival');
    const comparison = { id: 'theory', runId: voyage.id, purpose: 'forecast', actual: [], predicted: [8, 8.98],
      endS: 1200, metrics: { ideal_arrival_s: 750, ideal_fuel_kg: 2113.6 },
      controllerInput: { containerSpeed: { referenceMps: 8 } } } as VesselModelComparison;
    const result = buildArtifactPreview('comparison', [], [comparison], [voyage]);
    expect(result).toContain('理想到达时间 750.0 s');
    expect(result).toContain('理想燃油 2113.6 kg');
    expect(result).toContain('参考对水航速 8.0 m/s');
    expect(result).toContain('预测窗末值（1200 s）8.98 m/s');
    expect(result).not.toMatch(/RMSE|FIT/);
  });
});
