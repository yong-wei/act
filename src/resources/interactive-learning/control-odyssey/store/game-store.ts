import { create } from 'zustand';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_BASE_CONTROLLERS,
  CONTROL_MODULES,
  CONTROL_SHOP_CONFIG,
  DEFAULT_HARDWARE_LEVELS,
  getEffectiveTuningBounds,
  getTierConfig,
  normalizeCompensatorFrequencies,
  normalizeHardwareLevels,
  sanitizeUnusedParams,
} from '@/features/control-odyssey/domain/public-api';
import type {
  BaseControllerId,
  CompensatorConfig,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
  LevelTier,
  OdysseyInputTrace,
  OdysseyMetrics,
  OdysseyRunConfig,
  OdysseyStructureId,
  TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';
import type { CollisionDiagnosisResult } from '@/features/control-odyssey/domain/public-api';
import { clearTelemetry } from '../engine/telemetry-history';

export type GameState = 'IDLE' | 'RUNNING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';
export type ControlMode = 'MANUAL' | 'AUTO';

export interface GhostTraceSample {
  distance: number;
  y: number;
  r?: number;
  time?: number;
}

export interface GhostAppearanceSnapshot {
  controlMode: 'MANUAL' | 'AUTO';
  controllerId: BaseControllerId;
  compensatorKind: CompensatorKind;
  enableFeedforward: boolean;
  enableSpeedFeedback: boolean;
  enableSmithPredictor: boolean;
  enableTwoDof: boolean;
  hardwareLevels: ControlHardwareLevels;
}

export interface ControlOdysseyPidParams {
  kp: number;
  ki: number;
  kd: number;
  derivativeTau?: number;
  antiWindup?: boolean;
}

export interface ControlOdysseyExtraParams {
  speedFeedbackTau: number;
  speedFeedbackGain?: number;
  feedforwardGain: number;
  smithDelay: number;
}

const DEFAULT_COMPENSATOR: CompensatorConfig = {
  kind: 'none',
  gain: 1,
  zeroFreq: 2,
  poleFreq: 8,
  zeroFreq2: 1,
  poleFreq2: 0.5,
};

const DEFAULT_TWO_DOF: TwoDofConfig = {
  enabled: false,
  tauR: 0.4,
};

const MUTE_PREFERENCE_KEY = 'control-odyssey:muted';

const readInitialMutePreference = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTE_PREFERENCE_KEY) === '1';
  } catch {
    return false;
  }
};

const persistMutePreference = (muted: boolean) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUTE_PREFERENCE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
};

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const deriveLegacyControllerLevels = (
  unlockedStructures: readonly OdysseyStructureId[],
): Record<ControllerId, number> => {
  const has = (id: ControllerId) => unlockedStructures.includes(id);
  return {
    P: 1,
    PI: has('PI') ? 1 : 0,
    PD: has('PD') ? 1 : 0,
    PID: has('PID') ? 1 : 0,
    VFB: has('VFB') ? 1 : 0,
    FF: has('FF') ? 1 : 0,
    SMITH: has('SMITH') ? 1 : 0,
  };
};

const deriveLegacyUnlockedControllers = (
  unlockedStructures: readonly OdysseyStructureId[],
): ControllerId[] => {
  const allValid: readonly ControllerId[] = [...CONTROL_BASE_CONTROLLERS, ...CONTROL_MODULES];
  const filtered = allValid.filter((id) => unlockedStructures.includes(id));
  return filtered.length > 0 ? filtered : ['P'];
};

const ALL_ODYSSEY_STRUCTURES: readonly OdysseyStructureId[] = CONTROL_SHOP_CONFIG.items.map(
  (item) => item.unlocks.structure,
);

function enforceStateConstraints(
  state: Pick<
    ControlOdysseyState,
    | 'arenaAssigned'
    | 'currentLevelId'
    | 'currentTier'
    | 'controlMode'
    | 'controllerId'
    | 'unlockedStructures'
    | 'hardwareLevels'
    | 'pidParams'
    | 'extraParams'
    | 'compensator'
    | 'twoDof'
    | 'enableSpeedFeedback'
    | 'enableFeedforward'
    | 'enableSmithPredictor'
    | 'difficultyScale'
  >,
) {
  const tierConfig = getTierConfig(state.currentLevelId, state.currentTier);
  const effectiveStructures = state.arenaAssigned
    ? ALL_ODYSSEY_STRUCTURES
    : state.unlockedStructures;
  const effectiveHardware = state.arenaAssigned
    ? ARENA_STANDARD_HARDWARE_LEVELS
    : state.hardwareLevels;
  const bounds = getEffectiveTuningBounds(
    effectiveStructures,
    effectiveHardware,
    tierConfig.restriction,
  );

  const safeControllerId: BaseControllerId = bounds.allowedBaseControllers.includes(state.controllerId)
    ? state.controllerId
    : (bounds.allowedBaseControllers[0] ?? 'P');

  const hasI = safeControllerId === 'PI' || safeControllerId === 'PID';
  const hasD = safeControllerId === 'PD' || safeControllerId === 'PID';

  let enableSpeedFeedback = state.enableSpeedFeedback && bounds.allowedModules.includes('VFB');
  let enableFeedforward = state.enableFeedforward && bounds.allowedModules.includes('FF');
  let enableSmithPredictor = state.enableSmithPredictor && bounds.allowedModules.includes('SMITH');
  let twoDofEnabled = state.twoDof.enabled && bounds.allowedModules.includes('TWO_DOF');

  // Enforce Avionics slot cap
  let remainingSlots = bounds.avionicsSlots;
  const takeSlot = (wanted: boolean) => {
    if (!wanted || remainingSlots <= 0) return false;
    remainingSlots -= 1;
    return true;
  };
  enableSpeedFeedback = takeSlot(enableSpeedFeedback);
  enableFeedforward = takeSlot(enableFeedforward);
  enableSmithPredictor = takeSlot(enableSmithPredictor);
  twoDofEnabled = takeSlot(twoDofEnabled);

  const compensatorKind = bounds.allowedCompensators.includes(state.compensator.kind)
    ? state.compensator.kind
    : 'none';

  const compensator: CompensatorConfig =
    compensatorKind === 'none'
      ? { kind: 'none', gain: 1, zeroFreq: 1.5, poleFreq: 6, zeroFreq2: 1, poleFreq2: 0.25 }
      : normalizeCompensatorFrequencies(
          {
            kind: compensatorKind,
            gain: clampValue(state.compensator.gain, bounds.compensatorGain[0], bounds.compensatorGain[1]),
            zeroFreq: clampValue(
              state.compensator.zeroFreq,
              bounds.compensatorFreq[0],
              bounds.compensatorFreq[1],
            ),
            poleFreq: clampValue(
              state.compensator.poleFreq,
              bounds.compensatorFreq[0],
              bounds.compensatorFreq[1],
            ),
            zeroFreq2: clampValue(
              state.compensator.zeroFreq2 ?? 1,
              bounds.compensatorFreq[0],
              bounds.compensatorFreq[1],
            ),
            poleFreq2: clampValue(
              state.compensator.poleFreq2 ?? 0.25,
              bounds.compensatorFreq[0],
              bounds.compensatorFreq[1],
            ),
          },
          bounds.compensatorFreq,
        );

  const twoDof: TwoDofConfig = {
    enabled: twoDofEnabled,
    tauR: twoDofEnabled
      ? clampValue(state.twoDof.tauR, bounds.twoDofTauR[0], bounds.twoDofTauR[1])
      : 0,
  };

  const pidParams: ControlOdysseyPidParams = {
    kp: clampValue(state.pidParams.kp, bounds.kp[0], bounds.kp[1]),
    ki: hasI ? clampValue(state.pidParams.ki, bounds.ki[0], bounds.ki[1]) : 0,
    kd: hasD ? clampValue(state.pidParams.kd, bounds.kd[0], bounds.kd[1]) : 0,
    derivativeTau: hasD
      ? clampValue(state.pidParams.derivativeTau ?? 0.05, bounds.derivativeTau[0], bounds.derivativeTau[1])
      : 0.05,
    antiWindup: state.pidParams.antiWindup ?? true,
  };

  const extraParams: ControlOdysseyExtraParams = {
    speedFeedbackTau: enableSpeedFeedback
      ? clampValue(state.extraParams.speedFeedbackTau, bounds.speedFeedbackTau[0], bounds.speedFeedbackTau[1])
      : 0,
    speedFeedbackGain: enableSpeedFeedback
      ? clampValue(state.extraParams.speedFeedbackGain ?? 1.0, bounds.speedFeedbackGain[0], bounds.speedFeedbackGain[1])
      : 0,
    feedforwardGain: enableFeedforward
      ? clampValue(state.extraParams.feedforwardGain, bounds.feedforwardGain[0], bounds.feedforwardGain[1])
      : 0,
    smithDelay: enableSmithPredictor
      ? clampValue(state.extraParams.smithDelay, bounds.smithDelay[0], bounds.smithDelay[1])
      : 0,
  };

  const difficultyScale = state.arenaAssigned ? 1 : clampValue(state.difficultyScale, 0.7, 1.3);

  return {
    controllerId: safeControllerId,
    enableSpeedFeedback,
    enableFeedforward,
    enableSmithPredictor,
    compensator,
    twoDof,
    pidParams,
    extraParams,
    difficultyScale,
  };
}

export interface ControlOdysseyState {
  gameState: GameState;
  arenaAssigned: boolean;
  currentLevelId: string;
  score: number;
  distance: number;
  maxDistance: number;
  metrics: OdysseyMetrics;
  shipY: number;
  shipU: number;
  shipR: number;
  shipV: number;
  actuatorSaturated: boolean;
  resetToken: number;
  controlMode: ControlMode;
  pidParams: ControlOdysseyPidParams;
  extraParams: ControlOdysseyExtraParams;
  compensator: CompensatorConfig;
  twoDof: TwoDofConfig;
  currentTier: LevelTier;
  controllerId: BaseControllerId;
  unlockedStructures: OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  /** Legacy compatibility fields kept for existing tests/components. */
  unlockedControllers: ControllerId[];
  controllerLevels: Record<ControllerId, number>;
  enableSpeedFeedback: boolean;
  enableFeedforward: boolean;
  enableSmithPredictor: boolean;
  difficultyScale: number;
  autoOffset: number;
  controlCredits: number;
  runId: string;
  inputTrace: OdysseyInputTrace | null;
  liveTuningOpen: boolean;
  isMuted: boolean;
  ghostTrace: GhostTraceSample[] | null;
  ghostAppearance: GhostAppearanceSnapshot | null;
  lastCollisionDiagnosis: CollisionDiagnosisResult | null;

  setGameState: (state: GameState) => void;
  setArenaAssigned: (arenaAssigned: boolean) => void;
  setCurrentLevelId: (id: string) => void;
  setControlMode: (mode: ControlMode) => void;
  setCurrentTier: (tier: LevelTier) => void;
  setControllerId: (controllerId: BaseControllerId) => void;
  setUnlockedStructures: (structures: OdysseyStructureId[]) => void;
  setHardwareLevels: (levels: Partial<ControlHardwareLevels>) => void;
  setUnlockedControllers: (controllers: ControllerId[]) => void;
  setControllerLevels: (levels: Record<ControllerId, number>) => void;
  setSpeedFeedbackEnabled: (enabled: boolean) => void;
  setFeedforwardEnabled: (enabled: boolean) => void;
  setSmithPredictorEnabled: (enabled: boolean) => void;
  setCompensator: (patch: Partial<CompensatorConfig>) => void;
  setTwoDof: (patch: Partial<TwoDofConfig>) => void;
  setDifficultyScale: (scale: number) => void;
  setAutoOffset: (offset: number) => void;
  setControlCredits: (credits: number) => void;
  setPidParams: (params: Partial<ControlOdysseyPidParams>) => void;
  setExtraParams: (params: Partial<ControlOdysseyExtraParams>) => void;
  setLiveTuningOpen: (open: boolean) => void;
  setMuted: (muted: boolean) => void;
  setGhostTrace: (trace: GhostTraceSample[] | null) => void;
  setGhostAppearance: (appearance: GhostAppearanceSnapshot | null) => void;
  setLastCollisionDiagnosis: (diagnosis: CollisionDiagnosisResult | null) => void;
  applySanitizedConfig: (patch: {
    controlMode?: ControlMode;
    controllerId?: BaseControllerId;
    pidParams?: Partial<ControlOdysseyPidParams>;
    extraParams?: Partial<ControlOdysseyExtraParams>;
    compensator?: Partial<CompensatorConfig>;
    twoDof?: Partial<TwoDofConfig>;
    enableSpeedFeedback?: boolean;
    enableFeedforward?: boolean;
    enableSmithPredictor?: boolean;
  }) => void;
  updateMetrics: (
    shipY: number,
    shipU: number,
    shipR: number,
    distance: number,
    metrics: Partial<OdysseyMetrics>,
    extras?: { shipV?: number; actuatorSaturated?: boolean },
  ) => void;
  buildRunConfig: () => OdysseyRunConfig;
  resetGame: (newMaxDistance?: number) => void;
}

const createRunId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const useGameStore = create<ControlOdysseyState>((set, get) => ({
  gameState: 'IDLE',
  arenaAssigned: false,
  currentLevelId: 'level-1',
  score: 0,
  distance: 0,
  maxDistance: 3000,
  metrics: {
    maxOvershoot: 0,
    settlingTime: 0,
    avgRelativeError: 0,
    steadyError: 0,
    controlEnergy: 0,
    controlSmoothness: 0,
  },
  shipY: 200,
  shipU: 0,
  shipR: 200,
  shipV: 0,
  actuatorSaturated: false,
  resetToken: 0,
  controlMode: 'AUTO',
  pidParams: { kp: 1.6, ki: 0, kd: 0, derivativeTau: 0.05, antiWindup: true },
  extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0, smithDelay: 0 },
  compensator: { ...DEFAULT_COMPENSATOR },
  twoDof: { ...DEFAULT_TWO_DOF },
  currentTier: 'bronze',
  controllerId: 'P',
  unlockedStructures: ['P'],
  hardwareLevels: { ...DEFAULT_HARDWARE_LEVELS },
  unlockedControllers: ['P'],
  controllerLevels: { P: 1, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
  enableSpeedFeedback: false,
  enableFeedforward: false,
  enableSmithPredictor: false,
  difficultyScale: 1,
  autoOffset: 0,
  controlCredits: 0,
  inputTrace: null,
  runId: createRunId(),
  liveTuningOpen: false,
  isMuted: readInitialMutePreference(),
  ghostTrace: null,
  ghostAppearance: null,
  lastCollisionDiagnosis: null,

  setGameState: (state) => {
    if (state === 'IDLE') {
      clearTelemetry();
    }
    set({ gameState: state });
  },

  setArenaAssigned: (arenaAssigned) =>
    set((state) => {
      const next = {
        ...state,
        arenaAssigned,
        ...(arenaAssigned ? { controlMode: 'AUTO' as const, difficultyScale: 1 } : {}),
      };
      return {
        arenaAssigned,
        controlMode: next.controlMode,
        ...enforceStateConstraints(next),
      };
    }),

  setCurrentLevelId: (id) =>
    set((state) => {
      const next = { ...state, currentLevelId: id };
      return {
        currentLevelId: id,
        ...enforceStateConstraints(next),
      };
    }),

  setControlMode: (mode) =>
    set((state) => ({
      controlMode: state.arenaAssigned ? 'AUTO' : mode,
    })),

  setCurrentTier: (tier) =>
    set((state) => {
      const next = { ...state, currentTier: tier };
      return {
        currentTier: tier,
        ...enforceStateConstraints(next),
      };
    }),

  setControllerId: (controllerId) =>
    set((state) => {
      const next = { ...state, controllerId };
      return enforceStateConstraints(next);
    }),

  setUnlockedStructures: (structures) =>
    set((state) => {
      const normalizedSet = new Set<OdysseyStructureId>(structures);
      normalizedSet.add('P');
      const unlockedStructures = [...normalizedSet];
      const next = { ...state, unlockedStructures };
      return {
        unlockedStructures,
        unlockedControllers: deriveLegacyUnlockedControllers(unlockedStructures),
        controllerLevels: deriveLegacyControllerLevels(unlockedStructures),
        ...enforceStateConstraints(next),
      };
    }),

  setHardwareLevels: (levels) =>
    set((state) => {
      const hardwareLevels = normalizeHardwareLevels({ ...state.hardwareLevels, ...levels });
      const next = { ...state, hardwareLevels };
      return {
        hardwareLevels,
        ...enforceStateConstraints(next),
      };
    }),

  setUnlockedControllers: (controllers) =>
    set((state) => {
      const merged = new Set<OdysseyStructureId>(state.unlockedStructures);
      for (const c of controllers) merged.add(c);
      merged.add('P');
      const unlockedStructures = [...merged];
      const next = { ...state, unlockedStructures };
      return {
        unlockedStructures,
        unlockedControllers: deriveLegacyUnlockedControllers(unlockedStructures),
        ...enforceStateConstraints(next),
      };
    }),

  setControllerLevels: (levels) => set({ controllerLevels: levels }),

  setSpeedFeedbackEnabled: (enabled) =>
    set((state) => {
      const next = {
        ...state,
        enableSpeedFeedback: enabled,
        extraParams: {
          ...state.extraParams,
          speedFeedbackTau: enabled ? Math.max(0.05, state.extraParams.speedFeedbackTau) : 0,
          speedFeedbackGain: enabled ? Math.max(0.5, state.extraParams.speedFeedbackGain ?? 1.0) : 0,
        },
      };
      return enforceStateConstraints(next);
    }),

  setFeedforwardEnabled: (enabled) =>
    set((state) => {
      const next = {
        ...state,
        enableFeedforward: enabled,
        extraParams: {
          ...state.extraParams,
          feedforwardGain: enabled ? Math.max(0.2, state.extraParams.feedforwardGain) : 0,
        },
      };
      return enforceStateConstraints(next);
    }),

  setSmithPredictorEnabled: (enabled) =>
    set((state) => {
      const next = {
        ...state,
        enableSmithPredictor: enabled,
        extraParams: {
          ...state.extraParams,
          smithDelay: enabled ? Math.max(0.1, state.extraParams.smithDelay) : 0,
        },
      };
      return enforceStateConstraints(next);
    }),

  setCompensator: (patch) =>
    set((state) => {
      const kindChanged = patch.kind !== undefined && patch.kind !== state.compensator.kind;
      const defaultByKind: Partial<CompensatorConfig> =
        kindChanged && patch.kind === 'lead'
          ? { zeroFreq: 1.5, poleFreq: 6 }
          : kindChanged && patch.kind === 'lag'
            ? { zeroFreq: 2.0, poleFreq: 0.4 }
            : kindChanged && patch.kind === 'lead_lag'
              ? { zeroFreq: 1.5, poleFreq: 6, zeroFreq2: 1.0, poleFreq2: 0.25 }
              : {};
      const nextComp: CompensatorConfig = {
        ...state.compensator,
        ...defaultByKind,
        ...patch,
      };
      const next = { ...state, compensator: nextComp };
      return enforceStateConstraints(next);
    }),

  setTwoDof: (patch) =>
    set((state) => {
      const enabled = patch.enabled ?? state.twoDof.enabled;
      const tauR = enabled ? Math.max(0.05, patch.tauR ?? (state.twoDof.tauR || 0.4)) : 0;
      const next = { ...state, twoDof: { enabled, tauR } };
      return enforceStateConstraints(next);
    }),

  setDifficultyScale: (scale) =>
    set((state) => ({
      difficultyScale: state.arenaAssigned ? 1 : clampValue(scale, 0.7, 1.3),
    })),

  setAutoOffset: (offset) => set({ autoOffset: offset }),
  setControlCredits: (credits) => set({ controlCredits: credits }),

  setPidParams: (params) =>
    set((state) => {
      const next = {
        ...state,
        pidParams: { ...state.pidParams, ...params },
      };
      return enforceStateConstraints(next);
    }),

  setExtraParams: (params) =>
    set((state) => {
      const next = {
        ...state,
        extraParams: { ...state.extraParams, ...params },
      };
      return enforceStateConstraints(next);
    }),

  setLiveTuningOpen: (open) => set({ liveTuningOpen: open }),

  setMuted: (muted) => {
    persistMutePreference(muted);
    set({ isMuted: muted });
  },

  setGhostTrace: (trace) =>
    set((state) => ({
      ghostTrace: trace,
      ghostAppearance: trace ? state.ghostAppearance : null,
    })),
  setGhostAppearance: (appearance) => set({ ghostAppearance: appearance }),
  setLastCollisionDiagnosis: (diagnosis) => set({ lastCollisionDiagnosis: diagnosis }),

  applySanitizedConfig: (patch) =>
    set((state) => {
      const next = {
        ...state,
        controlMode: patch.controlMode ?? state.controlMode,
        controllerId: patch.controllerId ?? state.controllerId,
        pidParams: { ...state.pidParams, ...patch.pidParams },
        extraParams: { ...state.extraParams, ...patch.extraParams },
        compensator: { ...state.compensator, ...patch.compensator },
        twoDof: { ...state.twoDof, ...patch.twoDof },
        enableSpeedFeedback: patch.enableSpeedFeedback ?? state.enableSpeedFeedback,
        enableFeedforward: patch.enableFeedforward ?? state.enableFeedforward,
        enableSmithPredictor: patch.enableSmithPredictor ?? state.enableSmithPredictor,
      };
      return {
        controlMode: next.controlMode,
        ...enforceStateConstraints(next),
      };
    }),

  updateMetrics: (shipY, shipU, shipR, distance, metrics, extras) =>
    set((state) => ({
      shipY,
      shipU,
      shipR,
      distance,
      shipV: extras?.shipV ?? state.shipV,
      actuatorSaturated: extras?.actuatorSaturated ?? state.actuatorSaturated,
      metrics: { ...state.metrics, ...metrics },
    })),

  buildRunConfig: () => {
    const state = get();
    const tierConfig = getTierConfig(state.currentLevelId, state.currentTier);
    const effectiveStructures = state.arenaAssigned
      ? ALL_ODYSSEY_STRUCTURES
      : state.unlockedStructures;
    const effectiveHardware = state.arenaAssigned
      ? ARENA_STANDARD_HARDWARE_LEVELS
      : state.hardwareLevels;
    const bounds = getEffectiveTuningBounds(
      effectiveStructures,
      effectiveHardware,
      tierConfig.restriction,
    );
    const raw: OdysseyRunConfig = {
      controlMode: state.arenaAssigned ? 'AUTO' : state.controlMode,
      controllerId: state.controllerId,
      pidParams: {
        kp: state.pidParams.kp,
        ki: state.pidParams.ki,
        kd: state.pidParams.kd,
        derivativeTau: state.pidParams.derivativeTau ?? 0.05,
      },
      extraParams: {
        speedFeedbackTau: state.extraParams.speedFeedbackTau,
        speedFeedbackGain: state.extraParams.speedFeedbackGain ?? 1.0,
        feedforwardGain: state.extraParams.feedforwardGain,
        smithDelay: state.extraParams.smithDelay,
      },
      enableSpeedFeedback: state.enableSpeedFeedback,
      enableFeedforward: state.enableFeedforward,
      enableSmithPredictor: state.enableSmithPredictor,
      difficultyScale: state.arenaAssigned ? 1 : state.difficultyScale,
      compensator: state.compensator,
      twoDof: state.twoDof,
      hardwareLevels: effectiveHardware,
      seedVersion: 2,
    };
    return sanitizeUnusedParams(raw, {
      allowedBaseControllers: bounds.allowedBaseControllers,
      bannedStructures: bounds.bannedStructures,
    });
  },

  resetGame: (newMaxDistance = 3000) => {
    clearTelemetry();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('control-odyssey-clear-scope'));
    }

    set((state) => ({
      gameState: 'IDLE',
      score: 0,
      distance: 0,
      maxDistance: newMaxDistance,
      metrics: {
        maxOvershoot: 0,
        settlingTime: 0,
        avgRelativeError: 0,
        steadyError: 0,
        controlEnergy: 0,
        controlSmoothness: 0,
      },
      shipY: 200,
      shipU: 0,
      shipR: 200,
      shipV: 0,
      actuatorSaturated: false,
      autoOffset: 0,
      inputTrace: null,
      lastCollisionDiagnosis: null,
      runId: createRunId(),
      resetToken: state.resetToken + 1,
    }));
  },
}));
