/**
 * @vitest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { vesselCourseArtifactSchema } from '@/features/ilab/course-artifact-contract';
import { detectComparisonAnomalies } from '../experiments/curve-anomaly-detector';
import { ThreeLayerTopology } from '../experiments/three-layer-topology';
import { computeResidualDiagnostics } from '../experiments/mismatch-diagnostics';
import type { FrozenVesselStudentModel, VesselModelComparison } from '../experiments/student-analysis';
import { LNG_STEP_SPECS } from '../experiments/lng-step-specs';
import { StepObservationStage, buildArtifactPreview } from '../simulations/vessel-step-structured-fields';
import { VesselModelWorkbench } from '../experiments/model-workbench';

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

const fopdtModel: FrozenVesselStudentModel = {
  id: '00000000-0000-4000-8000-000000000101',
  scopeKey: 'lng:batch1',
  label: '本人航速模型',
  channel: 'shaft-reference-to-speed',
  createdAtMs: 1000,
  serverId: 'srv-model-1',
  contentHash: 'hash-1',
  payload: {
    experimentKey: 'lng',
    lineageKey: 'shaft-speed',
    structure: { kind: 'fopdt', k: 0.05, t_s: 120, delay_s: 4 },
    ioContract: { inputChannel: 'ShaftReference0', outputChannel: 'SpeedLog', inputUnit: 'r/min', outputUnit: 'm/s' },
    operatingPoint: { speedMps: 4, inputOrigin: 50, loadingRatio: 0.85 },
    identification: { algorithm: 'fopdt', settings: {}, identifiedOk: true, residualRms: 0.002 },
    trainingRuns: [{ runRef: '00000000-0000-4000-8000-000000000201', startS: 10, endS: 580 }],
    validationRuns: [],
    sampleDt: 0.2,
  },
};

const forecastComparison: VesselModelComparison = {
  id: '00000000-0000-4000-8000-000000000301',
  scopeKey: 'lng:batch1',
  modelId: fopdtModel.id,
  actuatorModelId: null,
  runId: '00000000-0000-4000-8000-000000000401',
  mode: 'independent_closed_loop',
  purpose: 'forecast',
  stepSequence: 7,
  startS: 0,
  endS: 1200,
  timeS: [0, 600, 1200],
  actual: [],
  predicted: [4.0, 2.0, 0.15],
  measuredInput: [],
  predictedInput: [50, 10, 0],
  predictedBowClearanceM: [1500, 600, 48.5],
  metrics: {},
  outputUnit: 'm/s',
  outputChannel: 'SpeedLog',
  createdAtMs: 2000,
  serverId: null,
};

describe('LNG 阶段一核心缺陷修复验证', () => {
  it('第 7 步 forecast 合同支持 stepSequence 且 buildArtifactPreview 不再置灰，点击一键引用可写入摘要', () => {
    const parsed = vesselCourseArtifactSchema.safeParse({
      reportClientRef: '00000000-0000-4000-8000-000000000901',
      courseKey: 'lng',
      courseVersion: 'seven-vessel-2026.11.14',
      comparison: {
        clientRef: forecastComparison.id,
        modelClientRef: forecastComparison.modelId,
        actuatorModelClientRef: null,
        runRef: forecastComparison.runId,
        mode: forecastComparison.mode,
        startS: 0,
        endS: 1200,
        stepSequence: 7,
        timeS: forecastComparison.timeS,
        actual: [],
        predicted: forecastComparison.predicted,
        measuredInput: [],
        predictedInput: forecastComparison.predictedInput,
        predictedBowClearanceM: forecastComparison.predictedBowClearanceM,
        metrics: {},
        purpose: 'forecast',
        outputUnit: 'm/s',
        outputChannel: 'SpeedLog',
        createdAtMs: 2000,
      },
    });
    expect(parsed.success).toBe(true);

    const preview = buildArtifactPreview('comparison', [fopdtModel], [forecastComparison], [], fopdtModel, forecastComparison.runId);
    expect(preview).toContain('运行前冻结预测');
    expect(preview).toContain('0.15 m/s');
    expect(preview).toContain('48.5 m');

    const changes: Record<string, string> = {};
    const host = mount(
      <StepObservationStage
        spec={LNG_STEP_SPECS[7]!.observationSpec!}
        readings={changes}
        samples={[]}
        runs={[]}
        models={[fopdtModel]}
        comparisons={[forecastComparison]}
        stepSeq={7}
        referenceModel={fopdtModel}
        plannedRunId={forecastComparison.runId}
        onChange={(k, v) => { changes[k] = v; }}
        onChangeBatch={(patch) => Object.assign(changes, patch)}
      />,
    );
    const quoteBtn = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('一键引用已冻结工件摘要'))!;
    expect(quoteBtn.disabled).toBe(false);
    act(() => {
      quoteBtn.click();
    });
    expect(changes.obs_artifact_summary).toContain('运行前冻结预测');
    expect(changes.observation).toContain('0.15 m/s');
  });

  it('第 5 步「未达到」输入框允许输入汉字且不被 normalizeNumericDraft 剥离，第 1 步配对按钮带 aria-pressed 与勾选图标', () => {
    const step5Batch = vi.fn();
    const host5 = mount(
      <StepObservationStage
        spec={LNG_STEP_SPECS[5]!.observationSpec!}
        readings={{}}
        samples={[]}
        runs={[]}
        models={[]}
        comparisons={[]}
        stepSeq={5}
        onChange={vi.fn()}
        onChangeBatch={step5Batch}
      />,
    );
    const input = host5.querySelector('input[aria-label="降至 0.2 m/s 耗时"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(input, '未达到');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(step5Batch).toHaveBeenCalledWith(expect.objectContaining({ obs_metric_reach_02_time: '未达到' }));

    const step1Spec = LNG_STEP_SPECS[1]!.observationSpec!;
    const selectedChoice = step1Spec.pairs![0]!.choices[0]!;
    const host1 = mount(
      <StepObservationStage
        spec={step1Spec}
        readings={{ obs_match_ref_rpm: selectedChoice }}
        samples={[]}
        runs={[]}
        models={[]}
        comparisons={[]}
        stepSeq={1}
        onChange={vi.fn()}
      />,
    );
    const activeBtn = host1.querySelector('button[aria-pressed="true"]') as HTMLButtonElement | null;
    expect(activeBtn).not.toBeNull();
    expect(activeBtn!.textContent).toContain(selectedChoice);
    expect(activeBtn!.querySelector('svg')).not.toBeNull();
  });

  it('LNG 轴速输入 49.69 r/min 不再触发假阳性饱和告警，且 ThreeLayerTopology 对 0.0030 保留 4 位小数', () => {
    const actual = [4.0, 4.08, 4.16, 4.185];
    const predicted = [4.0, 4.083, 4.163, 4.188];
    const timeS = [0, 100, 300, 600];
    const diagnostics = computeResidualDiagnostics({
      timeS,
      actual,
      predicted,
      outputUnit: 'm/s',
      outputChannel: 'SpeedLog',
    });
    expect(diagnostics.rmse).toBeCloseTo(0.0026, 3);
    const anomalies = detectComparisonAnomalies({
      comparison: { ...forecastComparison, purpose: 'validation', actual, predicted, timeS, measuredInput: [49.69, 52.17, 52.17, 52.17] },
      actual,
      predicted,
      diagnostics,
      unit: 'm/s',
      channelLabel: '对水航速',
    });
    expect(anomalies.some((item) => item.kind === 'actuator_saturation')).toBe(false);

    const html = renderToStaticMarkup(<ThreeLayerTopology diagnostics={diagnostics} />);
    expect(html).toContain('0.00');
    expect(html).not.toContain('全段 RMSE 0.00m/s');
  });

  it('第 7 步只读模型摘要传入 courseModels 时首帧即展示已冻结模型，不再先闪现「暂未冻结」', () => {
    const html = renderToStaticMarkup(
      <VesselModelWorkbench
        scopeKey="lng:batch1-init"
        runs={[]}
        courseModels={[{ ...fopdtModel, scopeKey: 'lng:batch1-init' }]}
        onArtifactsChange={vi.fn()}
        defaultChannel="shaft-reference-to-speed"
        courseKey="lng"
        stepSequence={7}
      />,
    );
    expect(html).toContain('已冻结模型只读摘要（有效 1 个');
    expect(html).not.toContain('本轮次暂未冻结学生辨识模型');
  });
});
