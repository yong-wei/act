import { describe, expect, it, vi } from 'vitest';

import { evaluateArenaSubmission } from '../evaluation/evaluator';
import { evaluateWhiteBoxSubmission } from '../evaluation/whitebox-evaluator';
import { defaultControlAnalysisService } from '../evaluation/control-analysis-service';
import { normalizeMetricValue, scoreMetricSatisfaction } from '../evaluation/scoring';
import { createPersistedArenaSubmission } from '../submissions/persistence';
import type { ControllerArtifact } from '../types';
import type { WhiteBoxEvaluationInput } from '../evaluation/types';

const validPidArtifact: ControllerArtifact = {
  id: 'artifact-pid-good',
  taskId: 'task-second-order-lead-pid',
  method: 'pid',
  params: { kp: 20, ki: 0, kd: 1 },
  createdAt: '2026-05-10T10:00:00.000Z',
};

function evaluateOfficialWhiteBox(input: WhiteBoxEvaluationInput) {
  return evaluateWhiteBoxSubmission({
    ...input,
    controlAnalysisService: input.controlAnalysisService ?? defaultControlAnalysisService,
  });
}

describe('arena white-box evaluation', () => {
  it('evaluates a valid PID artifact with metrics, satisfaction, and explanation', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-second-order-lead-pid',
      artifact: validPidArtifact,
    });

    expect(result.valid).toBe(true);
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.metrics.settlingTime).toBeGreaterThan(0);
    expect(result.metrics.overshoot).toBeGreaterThanOrEqual(0);
    expect(result.satisfaction.settlingTime).toBeGreaterThanOrEqual(0);
    expect(result.explanation.join(' ')).toContain('硬约束');
  });

  it('rejects unstable or non-finite artifacts before ranking', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-second-order-lead-pid',
      artifact: {
        ...validPidArtifact,
        id: 'artifact-pid-invalid',
        params: { kp: -1, ki: Number.NaN, kd: 0 },
      },
    });

    expect(result.valid).toBe(false);
    expect(result.score).toBe(0);
    expect(result.hardConstraintResults.some((item) => !item.passed)).toBe(true);
    expect(result.explanation.join(' ')).toContain('未进入正式排名');
    expect(Object.values(result.metrics).every(Number.isFinite)).toBe(true);
  });

  it('rejects a real unstable closed loop for the integrator task', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-integrator-low-frequency-balance',
      artifact: {
        id: 'artifact-pid-unstable-integrator',
        taskId: 'task-integrator-low-frequency-balance',
        method: 'pid',
        params: { kp: 0.1, ki: 10, kd: 0 },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.hardConstraintResults.find((item) => item.id === 'closed_loop_stable')?.passed).toBe(false);
  });

  it('treats PD submissions as controllers without an integrator pole for the official stability gate', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-second-order-lead-pid',
      artifact: {
        id: 'artifact-pd-reported-stable',
        taskId: 'task-second-order-lead-pid',
        method: 'pid',
        params: { kp: 250.583, ki: 0, kd: 29.128 },
        createdAt: '2026-05-15T10:00:00.000Z',
      },
    });

    expect(result.hardConstraintResults.find((item) => item.id === 'closed_loop_stable')?.passed).toBe(true);
  });

  it('rejects comfort submissions whose control energy exceeds the hard limit', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-comfort',
      artifact: {
        id: 'artifact-pid-energy-high',
        taskId: 'task-ship-roll-comfort',
        method: 'pid',
        params: { kp: 0.1, ki: 100, kd: 0 },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.metrics.controlEnergy).toBeGreaterThan(16);
    expect(result.hardConstraintResults.find((item) => item.id === 'control_not_saturated')?.passed).toBe(false);
  });

  it('rejects malformed serial compensator artifacts without defaulting missing params', async () => {
    const missingParams = await evaluateOfficialWhiteBox({
      taskId: 'task-second-order-lead-pid',
      artifact: {
        id: 'artifact-serial-missing',
        taskId: 'task-second-order-lead-pid',
        method: 'serial-compensator',
        params: {},
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });
    const wrongTypes = await evaluateOfficialWhiteBox({
      taskId: 'task-second-order-lead-pid',
      artifact: {
        id: 'artifact-serial-wrong-types',
        taskId: 'task-second-order-lead-pid',
        method: 'serial-compensator',
        params: { gain: 'bad', zero: true, pole: false },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(missingParams.valid).toBe(false);
    expect(wrongTypes.valid).toBe(false);
    expect(missingParams.explanation.join(' ')).toContain('gain 必须是有限数字');
  });

  it('evaluates composite compensation artifacts on block-diagram tasks', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-third-order-block-diagram',
      artifact: {
        id: 'artifact-composite-good',
        taskId: 'task-third-order-block-diagram',
        method: 'composite-compensation',
        params: {
          structure: 'prefilter-forward-local-feedback-disturbance',
          prefilterGain: 0.9,
          forwardGain: 2.2,
          localFeedbackGain: 0.7,
          disturbanceCompensation: 0.4,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(true);
    expect(result.score).toBeGreaterThan(0);
    expect(result.artifact.method).toBe('composite-compensation');
    expect(result.metrics.controlEnergy).toBeGreaterThan(0);
    expect(result.hardConstraintResults.every((item) => item.passed)).toBe(true);
  });

  it('rejects malformed composite compensation artifacts without defaulting missing params', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-third-order-block-diagram',
      artifact: {
        id: 'artifact-composite-missing',
        taskId: 'task-third-order-block-diagram',
        method: 'composite-compensation',
        params: {
          prefilterGain: 0.9,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.explanation.join(' ')).toContain('forwardGain 必须是有限数字');
  });

  it('rejects adversarial composite compensation parameters before ranking', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-third-order-block-diagram',
      artifact: {
        id: 'artifact-composite-adversarial',
        taskId: 'task-third-order-block-diagram',
        method: 'composite-compensation',
        params: {
          structure: 'prefilter-forward-local-feedback-disturbance',
          prefilterGain: 0.1,
          forwardGain: 0.5,
          localFeedbackGain: 2,
          disturbanceCompensation: 64,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.score).toBe(0);
    expect(result.explanation.join(' ')).toContain('disturbanceCompensation 不能超过 5');
  });

  it('evaluates bounded MPC templates with hidden scenario metrics', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-mpc-hidden-scenarios',
      artifact: {
        id: 'artifact-mpc-good',
        taskId: 'task-ship-roll-mpc-hidden-scenarios',
        method: 'mpc',
        params: {
          template: 'bounded-linear-mpc',
          predictionHorizon: 18,
          controlHorizon: 5,
          outputWeight: 1.4,
          controlWeight: 0.32,
          terminalWeight: 2,
          inputLimit: 4.5,
          sampleTime: 0.1,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(true);
    expect(result.artifact.method).toBe('mpc');
    expect(result.metrics.hiddenScenarioWorst).toBeGreaterThan(0);
    expect(result.satisfaction.hiddenScenarioWorst).toBeGreaterThanOrEqual(0);
    expect(result.hardConstraintResults.find((item) => item.id === 'hidden_scenarios_passed')?.passed).toBe(true);
  });

  it('rejects adversarial MPC templates before hidden-scenario ranking', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-mpc-hidden-scenarios',
      artifact: {
        id: 'artifact-mpc-adversarial',
        taskId: 'task-ship-roll-mpc-hidden-scenarios',
        method: 'mpc',
        params: {
          template: 'bounded-linear-mpc',
          predictionHorizon: 2,
          controlHorizon: 8,
          outputWeight: 0,
          controlWeight: 0.001,
          terminalWeight: 0,
          inputLimit: 30,
          sampleTime: 0.001,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.score).toBe(0);
    expect(result.explanation.join(' ')).toContain('predictionHorizon 必须在 4 到 60 之间');
  });

  it('never falls back to unity feedback when bounded MPC diverges on an unstable plant', async () => {
    const unstablePlantMpcResult = await defaultControlAnalysisService.compute({
      runtimeMode: 'analysis',
      evaluateArenaMetrics: true,
      plant: { numerator: [2], denominator: [1, -1] },
      structures: [],
      outputs: ['step_response', 'bode'],
      timeRange: { start: 0, end: 15, samples: 120 },
      frequencyRange: { min: 0.01, max: 100, samples: 80 },
      rootLocus: { minGain: 0, maxGain: 10, samples: 16, currentGain: 1 },
      advancedController: {
        method: 'mpc',
        predictionHorizon: 4,
        controlHorizon: 2,
        outputWeight: 1,
        controlWeight: 0.5,
        terminalWeight: 0.5,
        inputLimit: 0.05,
        sampleTime: 0.1,
      },
    });

    expect(unstablePlantMpcResult.metrics.closedLoopStable).toBe(false);
    expect(unstablePlantMpcResult.metrics.hiddenScenarioWorst).toBe(9.99);
  });

  it('evaluates optimization-assisted PID templates with robust hidden scenario metrics', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-optimized-pid-robust',
      artifact: {
        id: 'artifact-optimized-pid-good',
        taskId: 'task-ship-roll-optimized-pid-robust',
        method: 'optimized-pid',
        params: {
          template: 'bounded-optimized-pid',
          speedWeight: 1.2,
          energyWeight: 0.7,
          robustnessWeight: 1.4,
          overshootWeight: 0.9,
          searchBudget: 80,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(true);
    expect(result.artifact.method).toBe('optimized-pid');
    expect(result.metrics.hiddenScenarioWorst).toBeGreaterThan(0);
    expect(result.hardConstraintResults.find((item) => item.id === 'hidden_scenarios_passed')?.passed).toBe(true);
  });

  it('rejects adversarial optimization tuning templates before ranking', async () => {
    const result = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-optimized-pid-robust',
      artifact: {
        id: 'artifact-optimized-pid-adversarial',
        taskId: 'task-ship-roll-optimized-pid-robust',
        method: 'optimized-pid',
        params: {
          template: 'bounded-optimized-pid',
          speedWeight: 0,
          energyWeight: 0,
          robustnessWeight: 0,
          overshootWeight: 0,
          searchBudget: 9999,
        },
        createdAt: '2026-05-10T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.score).toBe(0);
    expect(result.explanation.join(' ')).toContain('searchBudget 必须在 10 到 240 之间');
  });

  it('evaluates ship roll comfort and robust disturbance tasks with Rust analysis metrics', async () => {
    const comfortResult = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-comfort',
      artifact: {
        id: 'artifact-comfort-pid-good',
        taskId: 'task-ship-roll-comfort',
        method: 'pid',
        params: { kp: 2.1, ki: 1.2, kd: 0.8 },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });
    const strong = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-robust-disturbance',
      artifact: {
        id: 'artifact-robust-pid-good',
        taskId: 'task-ship-roll-robust-disturbance',
        method: 'pid',
        params: { kp: 1.8, ki: 1.0, kd: 0.7 },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });
    const weak = await evaluateOfficialWhiteBox({
      taskId: 'task-ship-roll-robust-disturbance',
      artifact: {
        id: 'artifact-robust-pid-weak',
        taskId: 'task-ship-roll-robust-disturbance',
        method: 'pid',
        params: { kp: 0.2, ki: 0, kd: 0 },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });

    expect(comfortResult.valid).toBe(true);
    expect(comfortResult.metrics.comfortBandPeak).toBeGreaterThan(0);
    expect(strong.valid).toBe(true);
    expect(strong.metrics.hiddenScenarioWorst).toBeGreaterThan(0);
    expect(strong.hardConstraintResults.every((item) => item.passed)).toBe(true);
    expect(weak.valid).toBe(false);
    expect(weak.hardConstraintResults.find((item) => item.id === 'hidden_scenarios_passed')?.passed).toBe(false);
  });

  it('evaluates unstable plant stabilization challenges with closed-loop gates', async () => {
    const stabilizing = await evaluateOfficialWhiteBox({
      taskId: 'task-unstable-first-order-stabilization',
      artifact: {
        id: 'artifact-unstable-pid-good',
        taskId: 'task-unstable-first-order-stabilization',
        method: 'pid',
        params: { kp: 2, ki: 1, kd: 1 },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });
    const weak = await evaluateOfficialWhiteBox({
      taskId: 'task-unstable-first-order-stabilization',
      artifact: {
        id: 'artifact-unstable-pid-weak',
        taskId: 'task-unstable-first-order-stabilization',
        method: 'pid',
        params: { kp: 0.2, ki: 0, kd: 0 },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });

    expect(stabilizing.valid).toBe(true);
    expect(stabilizing.score).toBeGreaterThan(0);
    expect(stabilizing.metrics.settlingTime).toBeGreaterThan(0);
    expect(stabilizing.hardConstraintResults.find((item) => item.id === 'closed_loop_stable')?.passed).toBe(true);
    expect(weak.valid).toBe(false);
    expect(weak.hardConstraintResults.find((item) => item.id === 'closed_loop_stable')?.passed).toBe(false);
  });

  it('fails closed for code-controller artifacts without an external sandbox result', async () => {
    const result = await evaluateArenaSubmission({
      taskId: 'task-ship-roll-mpc-hidden-scenarios',
      artifact: {
        id: 'artifact-code-controller',
        taskId: 'task-ship-roll-mpc-hidden-scenarios',
        method: 'code-controller',
        params: {
          language: 'typescript',
          sourceHash: `sha256:${'1'.repeat(64)}`,
          entryPoint: 'controller.step',
          deterministicSeed: 'arena-seed-2026',
          dependencyLockHash: `sha256:${'2'.repeat(64)}`,
          runtimeLimitMs: 50,
          memoryLimitMb: 32,
        },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
    });

    expect(result.valid).toBe(false);
    expect(result.score).toBe(0);
    expect(result.hardConstraintResults.find((item) => item.id === 'external_sandbox_verified')?.passed).toBe(false);
    expect(result.explanation.join(' ')).toContain('代码型控制器需要外部沙箱验证');
    expect(result.explanation.join(' ')).toContain('禁止网络访问');
    expect(result.explanation.join(' ')).toContain('内存限制');
    expect(result.explanation.join(' ')).toContain('固定随机种子');
    expect(result.explanation.join(' ')).toContain('依赖锁');
    expect(result.explanation.join(' ')).toContain('禁止访问真实模型内部参数');
  });

  it('rejects direct code-controller persistence before creating official records', async () => {
    const store = {
      findEvaluationByHash: vi.fn(),
      createEvaluation: vi.fn(),
      upsertArtifact: vi.fn(),
      createSubmission: vi.fn(),
    };

    await expect(createPersistedArenaSubmission({
      taskId: 'task-ship-roll-mpc-hidden-scenarios',
      artifact: {
        id: 'artifact-code-controller-forged',
        taskId: 'task-ship-roll-mpc-hidden-scenarios',
        method: 'code-controller',
        params: {
          language: 'typescript',
          sourceCode: 'export function step() { return 0; }',
          sourceHash: `sha256:${'1'.repeat(64)}`,
          entryPoint: 'controller.step',
          deterministicSeed: 'arena-seed-2026',
          dependencyLockHash: `sha256:${'2'.repeat(64)}`,
          runtimeLimitMs: 50,
          memoryLimitMb: 32,
        },
        createdAt: '2026-05-11T10:00:00.000Z',
      },
      userId: 'student-code',
      studentLabel: '代码学生',
      submittedAt: '2026-05-11T10:01:00.000Z',
      store,
    })).rejects.toThrow('Controller method code-controller is not allowed');

    expect(store.findEvaluationByHash).not.toHaveBeenCalled();
    expect(store.createEvaluation).not.toHaveBeenCalled();
    expect(store.upsertArtifact).not.toHaveBeenCalled();
    expect(store.createSubmission).not.toHaveBeenCalled();
  });

  it('normalizes metric values and uses weighted geometric scoring', () => {
    expect(normalizeMetricValue({ direction: 'minimize', idealValue: 2, unacceptableValue: 8 }, 2)).toBe(1);
    expect(normalizeMetricValue({ direction: 'minimize', idealValue: 2, unacceptableValue: 8 }, 8)).toBe(0);

    const score = scoreMetricSatisfaction(
      { settlingTime: 0.8, overshoot: 0.7, steadyStateError: 1, itae: 0.6 },
      { settlingTime: 1, overshoot: 1, steadyStateError: 1, itae: 1 },
    );

    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(100);
    expect(scoreMetricSatisfaction(
      { settlingTime: 1, overshoot: 0, steadyStateError: 1, itae: 1 },
      { settlingTime: 1, overshoot: 1, steadyStateError: 1, itae: 1 },
    )).toBe(0);
  });
});
