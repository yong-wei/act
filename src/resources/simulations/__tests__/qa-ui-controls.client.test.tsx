// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { preloadServerControlEngine } from '@/lib/control-engine/wasm-server';
import { Slider } from '@/components/ui/slider';
import { SimulationActionAlert } from '../components/simulation-action-alert';
import { SimulationMissionTracker } from '../components/simulation-ui';
import { DestroyerCourseControls } from '../experiments/destroyer-course-controls';
import { VesselStepForm } from '../simulations/vessel-experiment-panels';
import { destroyerCourseExperiment } from '../experiments/destroyer-experiment';
import { preloadVirtualSimulationRuntime } from '../physics/simulation-engine-facade';
import type { FrozenVesselStudentModel } from '../experiments/student-analysis';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof globalThis.ResizeObserver;
}

let root: Root;
let container: HTMLDivElement;

beforeAll(async () => {
  preloadServerControlEngine();
  await preloadVirtualSimulationRuntime();
}, 30000);

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('QA 修复验证：居中双极滑块、键盘舵角、Step 1 结束后配对与警告文案', () => {
  it('centeredOrigin=0 时 0° 填充宽为 0%，负舵左扩、正舵右扩', async () => {
    await act(async () => {
      root.render(<Slider value={[0]} min={-35} max={35} step={1} centeredOrigin={0} aria-label="手操舵角" />);
    });
    const fillZero = container.querySelector('[data-slider-bipolar-fill]') as HTMLElement;
    expect(fillZero.style.left).toBe('50%');
    expect(fillZero.style.width).toBe('0%');

    await act(async () => {
      root.render(<Slider value={[-17.5]} min={-35} max={35} step={1} centeredOrigin={0} aria-label="手操舵角" />);
    });
    const fillNeg = container.querySelector('[data-slider-bipolar-fill]') as HTMLElement;
    expect(fillNeg.style.left).toBe('25%');
    expect(fillNeg.style.width).toBe('25%');

    await act(async () => {
      root.render(<Slider value={[17.5]} min={-35} max={35} step={1} centeredOrigin={0} aria-label="手操舵角" />);
    });
    const fillPos = container.querySelector('[data-slider-bipolar-fill]') as HTMLElement;
    expect(fillPos.style.left).toBe('50%');
    expect(fillPos.style.width).toBe('25%');
  });

  it('055 第 1 步支持键盘方向键调舵并屏蔽输入框内的按键', async () => {
    let settings = {
      controlMode: 'manual' as const,
      manualRudderDeg: 0,
      pid: { kp: 1, ki: 0, kd: 0 },
      derivativeFilterTauS: 0.2,
      integralTrackingEnabled: true,
      integralTrackingTimeS: 1,
      kpMultiplier: 1,
      kdMultiplier: 1,
      kiMultiplier: 0,
      speedVariant: '8' as const,
      environmentVariant: 'P0' as const,
      schemeSourceRunId: '',
    };
    const setSettings = vi.fn((updater: ((prev: typeof settings) => typeof settings) | typeof settings) => {
      settings = typeof updater === 'function' ? updater(settings) : updater;
    });

    const session = {
      step: destroyerCourseExperiment.steps[0],
      activeSeq: 1,
      busy: false,
      tour: { active: false },
      notifyFeedback: vi.fn(),
      course: {
        ready: true,
        running: true,
        completed: false,
        settings,
        setSettings,
        models: [],
        comparisons: [],
        runs: [],
        designModelId: '',
        setDesignModelId: vi.fn(),
        reportRunIds: [],
        setReportRunIds: vi.fn(),
        plannedRunId: 'plan-1',
        start: vi.fn(),
        pause: vi.fn(),
        reset: vi.fn(),
        freezePrediction: vi.fn(),
      },
    } as unknown as VesselExperimentController<typeof settings>;

    await act(async () => {
      root.render(
        <div>
          <input data-test-input />
          <DestroyerCourseControls session={session} timeS={10} />
        </div>,
      );
    });

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(settings.manualRudderDeg).toBe(1);

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
    });
    expect(settings.manualRudderDeg).toBe(-4);

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }));
    });
    expect(settings.manualRudderDeg).toBe(0);

    const inputEl = container.querySelector('[data-test-input]') as HTMLInputElement;
    inputEl.focus();
    await act(async () => {
      inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(settings.manualRudderDeg).toBe(0);
  });

  it('Step 1 运行结束后 6 项配对按钮可点，缺项点击提交提示明确配对计数且弹窗标题不误导', async () => {
    const onSubmit = vi.fn();
    const onBlockedSubmit = vi.fn();
    const onChange = vi.fn();

    await act(async () => {
      root.render(
        <>
          <SimulationActionAlert message="缺少配对" tone="warning" triggerSeq={1} />
          <VesselStepForm
            step={destroyerCourseExperiment.steps[0]}
            readings={{ prediction: '预测理由', interpretation: '因果解释' }}
            message=""
            busy={false}
            reportEnabled={false}
            showReport={false}
            courseRunning={false}
            courseCompleted
            stepHasRunStarted
            samples={[{ time: 60, values: { heading: 1 } }]}
            onChange={onChange}
            onSubmit={onSubmit}
            onBlockedSubmit={onBlockedSubmit}
            onReport={vi.fn()}
            onAsk={vi.fn()}
          />
        </>,
      );
    });

    const alertEl = container.querySelector('[data-sim-action-alert]') as HTMLElement;
    expect(alertEl.textContent).toContain('操作提示');
    expect(alertEl.textContent).not.toContain('请先满足前置条件');
    expect(alertEl.className).toContain('bg-amber-50/95');
    expect(alertEl.className).toContain('text-amber-950');
    expect(alertEl.className).not.toContain('bg-amber-950/92');

    const pairBtn = container.querySelector('[data-step-observation] button') as HTMLButtonElement;
    expect(pairBtn.disabled).toBe(false);
    await act(async () => {
      pairBtn.click();
    });
    expect(onChange).toHaveBeenCalled();

    const submitBtn = container.querySelector('[data-vessel-submit]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
    await act(async () => {
      submitBtn.click();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onBlockedSubmit).toHaveBeenCalledWith(expect.stringContaining('0/6'));
  });

  it('SimulationMissionTracker 展示实时初评标签与平台版本号', async () => {
    await act(async () => {
      root.render(
        <SimulationMissionTracker
          seq={2}
          total={20}
          title="测量舵机动态"
          doneSeqs={[1]}
          earnedPoints={3}
          scoreLabel="初评"
          maxPoints={100}
        />,
      );
    });
    const tracker = container.querySelector('[data-simulation-mission-tracker]') as HTMLElement;
    expect(tracker.textContent).toContain('初评 3');
    expect(tracker.textContent).toContain('/ 100');
    expect(tracker.querySelector('[data-app-version]')).not.toBeNull();
  });

  it('提交等待状态展示「正在提交核验…」文案，第 9 步异常小 Kp 警告与 0.5/1/2 倍快捷按钮正确联动', async () => {
    await act(async () => {
      root.render(
        <VesselStepForm
          step={destroyerCourseExperiment.steps[8]!}
          readings={{}}
          message=""
          busy
          reportEnabled={false}
          showReport={false}
          courseRunning={false}
          courseCompleted
          stepHasRunStarted
          samples={[]}
          onChange={vi.fn()}
          onSubmit={vi.fn()}
          onReport={vi.fn()}
          onAsk={vi.fn()}
        />,
      );
    });
    const busySubmit = container.querySelector('[data-vessel-submit]') as HTMLButtonElement;
    expect(busySubmit.disabled).toBe(true);
    expect(busySubmit.textContent).toContain('正在提交核验…');

    const badHullModel: FrozenVesselStudentModel = {
      id: 'bad-hull-8',
      scopeKey: 'destroyer:s9',
      channel: 'rudder-to-yaw',
      label: '异常高增益 8 m/s 模型',
      createdAtMs: 1,
      serverId: null,
      contentHash: null,
      payload: {
        experimentKey: 'destroyer',
        lineageKey: 'bad-lin',
        structure: { kind: 'nomoto1', k: 579.5, t_s: 11.56 },
        ioContract: { inputChannel: 'SurfaceEncoder0', outputChannel: 'YawRate', inputUnit: '°', outputUnit: '°/s' },
        operatingPoint: { speedMps: 8, inputOrigin: 5, outputOrigin: 0 },
        identification: { algorithm: 'oe', settings: {}, identifiedOk: true },
        trainingRuns: [{ runRef: 'run-3', startS: 25, endS: 300 }],
        validationRuns: [],
        sampleDt: 0.05,
      },
    };
    let settings = {
      controlMode: 'p' as const,
      manualRudderDeg: 0,
      pid: { kp: 0, ki: 0, kd: 0 },
      derivativeFilterTauS: 0.2 as const,
      integralTrackingEnabled: true,
      integralTrackingTimeS: 1,
      kpMultiplier: undefined as number | undefined,
      variant: 'default',
      predictionActuatorId: '',
      controllerSourceRunId: '',
    };
    const setSettings = vi.fn((updater: ((prev: typeof settings) => typeof settings) | typeof settings) => {
      settings = typeof updater === 'function' ? updater(settings) : updater;
    });
    const step9Session = {
      step: destroyerCourseExperiment.steps[8]!,
      activeSeq: 9,
      busy: false,
      tour: { active: false },
      notifyFeedback: vi.fn(),
      course: {
        ready: true,
        running: false,
        completed: false,
        settings,
        setSettings,
        models: [badHullModel],
        comparisons: [],
        runs: [],
        designModelId: 'bad-hull-8',
        setDesignModelId: vi.fn(),
        reportRunIds: [],
        setReportRunIds: vi.fn(),
        plannedRunId: 'plan-9',
        start: vi.fn(),
        pause: vi.fn(),
        reset: vi.fn(),
        freezePrediction: vi.fn(),
      },
    } as unknown as VesselExperimentController<typeof settings>;

    await act(async () => {
      root.render(<DestroyerCourseControls session={step9Session} timeS={0} />);
    });
    expect(container.querySelector('[data-destroyer-abnormal-kp-warning]')).not.toBeNull();
    const btn2x = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === '2倍');
    expect(btn2x).toBeDefined();
    await act(async () => {
      btn2x!.click();
    });
    expect(settings.kpMultiplier).toBe(2);
  });
});
