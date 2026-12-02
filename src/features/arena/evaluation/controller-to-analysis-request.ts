import type { ChallengeObject, ChallengeTask, ControllerArtifact } from '../types';
import type { ControlAnalysisRequest, StructureSpec } from '@/resources/control-system/analysis/types';

export function buildArenaControlAnalysisRequest(input: {
  task: ChallengeTask;
  object: ChallengeObject;
  artifact: ControllerArtifact;
}): ControlAnalysisRequest {
  const { object, artifact } = input;
  if (!object.model) {
    throw new Error(`Object ${object.id} does not expose a transfer-function model.`);
  }

  const timeRange = object.timeRange ?? { start: 0, end: 20, samples: 401 };
  const frequencyRange = object.frequencyRange ?? { min: 0.1, max: 100, samples: 140 };
  const params = artifact.params as Record<string, unknown>;
  const num = (key: string, fallback: number): number => {
    const val = params[key];
    return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  };

  let structures: StructureSpec[] = [];
  let advancedController: ControlAnalysisRequest['advancedController'];
  let rootLocusCurrentGain = 1;

  if (artifact.method === 'pid') {
    structures = [{
      kind: 'pid',
      enabled: true,
      params: {
        kp: num('kp', 1),
        ki: num('ki', 0),
        kd: num('kd', 0),
      },
      label: 'C(s)',
    }];
  } else if (artifact.method === 'serial-compensator') {
    const gain = num('gain', 1);
    const zero = num('zero', 1);
    const pole = num('pole', 4);
    if (pole <= 0) throw new Error('serial-compensator pole must be positive');
    if (zero <= 0) throw new Error('serial-compensator zero must be positive');
    rootLocusCurrentGain = gain;
    structures = [
      {
        kind: 'gain',
        enabled: true,
        params: { k: gain },
        label: 'K',
      },
      {
        kind: zero < pole ? 'lead' : 'lag',
        enabled: true,
        params: {
          k: 1,
          tau: 1 / zero,
          alpha: zero / pole,
          beta: zero / pole,
        },
        label: 'C(s)',
      },
    ];
  } else if (artifact.method === 'composite-compensation') {
    advancedController = {
      method: 'composite-compensation',
      prefilterGain: num('prefilterGain', 0.9),
      forwardGain: num('forwardGain', 2.0),
      localFeedbackGain: num('localFeedbackGain', 0.5),
      disturbanceCompensation: num('disturbanceCompensation', 0.4),
    };
  } else if (artifact.method === 'mpc') {
    advancedController = {
      method: 'mpc',
      predictionHorizon: Math.round(num('predictionHorizon', 18)),
      controlHorizon: Math.round(num('controlHorizon', 5)),
      outputWeight: num('outputWeight', 1.4),
      controlWeight: num('controlWeight', 0.32),
      terminalWeight: num('terminalWeight', 2.0),
      inputLimit: num('inputLimit', 4.5),
      sampleTime: num('sampleTime', 0.1),
    };
  } else if (artifact.method === 'optimized-pid') {
    advancedController = {
      method: 'optimized-pid',
      speedWeight: num('speedWeight', 1.2),
      energyWeight: num('energyWeight', 0.7),
      robustnessWeight: num('robustnessWeight', 1.4),
      overshootWeight: num('overshootWeight', 0.9),
      searchBudget: Math.round(num('searchBudget', 80)),
    };
  } else {
    throw new Error(`Controller method ${artifact.method} is not supported by the Rust analysis evaluator.`);
  }

  return {
    runtimeMode: 'analysis',
    caseId: `arena-eval-${artifact.taskId}`,
    evaluateArenaMetrics: true,
    plant: {
      numerator: object.model.numerator,
      denominator: object.model.denominator,
      coefficientOrder: 'descending',
      label: object.name,
    },
    structures,
    ...(advancedController ? { advancedController } : {}),
    outputs: ['step_response', 'root_locus', 'magnitude', 'phase', 'bode', 'control_signal'],
    responseType: 'step',
    timeRange,
    frequencyRange,
    rootLocus: {
      minGain: 0,
      maxGain: Math.max(40, rootLocusCurrentGain * 2),
      samples: 48,
      currentGain: rootLocusCurrentGain,
    },
  };
}
