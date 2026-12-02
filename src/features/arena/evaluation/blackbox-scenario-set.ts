export interface CruiseRollHiddenScenario {
  id: string;
  duration: number;
  sampleTime: number;
  initialRoll: number;
  environmentPreset: string;
  waveHsM: number;
  waveTpS: number;
  windSpeedMps?: number;
  currentSpeedMps?: number;
  seed: number;
  rollLimit: number;
  controlLimit: number;
}

export interface CruiseRollHiddenScenarioSet {
  id: string;
  vesselId: string;
  scenarios: readonly CruiseRollHiddenScenario[];
}

export const CRUISE_ROLL_HIDDEN_OFFICIAL_SCENARIO_SET_ID = 'cruise-roll-hidden-official-v2';

export const CRUISE_ROLL_HIDDEN_OFFICIAL_SCENARIO_SET: CruiseRollHiddenScenarioSet = {
  id: CRUISE_ROLL_HIDDEN_OFFICIAL_SCENARIO_SET_ID,
  vesselId: 'cruise-adora',
  scenarios: [
    {
      id: 'official-hidden-1',
      duration: 12,
      sampleTime: 0.2,
      initialRoll: 0.12,
      environmentPreset: 'V1',
      waveHsM: 1.4,
      waveTpS: 8.5,
      seed: 20261201,
      rollLimit: 0.75,
      controlLimit: 5,
    },
    {
      id: 'official-hidden-2',
      duration: 14,
      sampleTime: 0.2,
      initialRoll: -0.15,
      environmentPreset: 'E1',
      waveHsM: 2.0,
      waveTpS: 9.2,
      windSpeedMps: 9.0,
      currentSpeedMps: 0.35,
      seed: 20261202,
      rollLimit: 0.75,
      controlLimit: 4.8,
    },
    {
      id: 'official-hidden-3',
      duration: 14,
      sampleTime: 0.2,
      initialRoll: 0.17,
      environmentPreset: 'E2',
      waveHsM: 2.4,
      waveTpS: 10.0,
      windSpeedMps: 11.0,
      currentSpeedMps: 0.45,
      seed: 20261203,
      rollLimit: 0.75,
      controlLimit: 4.8,
    },
  ],
};
