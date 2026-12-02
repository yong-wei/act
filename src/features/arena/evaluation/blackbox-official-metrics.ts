import { computeArenaBlackBoxOfficialEvalServer } from '@/lib/control-engine/server';
import type { CruiseRollHiddenScenarioSet } from './blackbox-scenario-set';

export interface CruiseRollOfficialController {
  experimentCount: number;
  controllerGain: number;
  dampingCompensation: number;
  energyBudget: number;
}

export function evaluateCruiseRollOfficialMetrics({
  controller,
  scenarioSet,
}: {
  controller: CruiseRollOfficialController;
  scenarioSet: CruiseRollHiddenScenarioSet;
}): Record<string, number> {
  const result = computeArenaBlackBoxOfficialEvalServer({
    modelId: 'arena_blackbox_official_eval',
    vesselId: scenarioSet.vesselId || 'cruise-adora',
    scenarioSetId: scenarioSet.id,
    scenarios: scenarioSet.scenarios.map((scenario) => ({
      id: scenario.id,
      duration: scenario.duration,
      sampleTime: scenario.sampleTime,
      initialRoll: scenario.initialRoll,
      environmentPreset: scenario.environmentPreset,
      waveHsM: scenario.waveHsM,
      waveTpS: scenario.waveTpS,
      windSpeedMps: scenario.windSpeedMps,
      currentSpeedMps: scenario.currentSpeedMps,
      seed: scenario.seed,
      rollLimit: scenario.rollLimit,
      controlLimit: scenario.controlLimit,
    })),
    controller: {
      experimentCount: controller.experimentCount,
      controllerGain: controller.controllerGain,
      dampingCompensation: controller.dampingCompensation,
      energyBudget: controller.energyBudget,
    },
  });

  return result.metrics;
}
