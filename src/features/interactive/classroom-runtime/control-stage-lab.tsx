'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Send, Sparkles } from 'lucide-react';

import type {
  ComplexPoint,
  ControlAnalysisRequest,
  ControlAnalysisResult,
  StaticShipCruiseMode,
  StructureSpec,
} from '@/resources/control-system/analysis/types';
import { useControlEngine } from '@/resources/control-system/analysis/use-control-engine';

import {
  INITIAL_SHIP_CRUISE_STATE,
  ShipCruiseStaticLabPanel,
  type ShipCruiseControlState,
} from './ship-cruise-static-lab';
import type {
  ClassroomHotspotBucket,
  ClassroomParamScatterPoint,
} from './types';

export type ControlStageLabScene =
  | 'first_order_anchor'
  | 'second_order_spectrum'
  | 'feasible_region_challenge'
  | 'three_domain_ship'
  | 'curve_hotspot_quiz'
  | 'pole_zero_explorer'
  | 'bode_nyquist_lab'
  | 'routh_stability_lab'
  | 'root_locus_lab'
  | 'compensator_design_lab'
  | 'ship_cruise_static_lab';

export const REGISTERED_CONTROL_STAGE_LAB_SCENES: readonly ControlStageLabScene[] = [
  'first_order_anchor',
  'second_order_spectrum',
  'feasible_region_challenge',
  'three_domain_ship',
  'curve_hotspot_quiz',
  'pole_zero_explorer',
  'bode_nyquist_lab',
  'routh_stability_lab',
  'root_locus_lab',
  'compensator_design_lab',
  'ship_cruise_static_lab',
];

const REGISTERED_SCENE_SET = new Set<string>(REGISTERED_CONTROL_STAGE_LAB_SCENES);

export interface FeasibleRegionSpec {
  maxOvershootPercent: number;
  maxSettlingTimeSec: number;
  minZeta: number;
  minSigma: number;
}

export interface ControlStageLabConfig {
  scene: ControlStageLabScene;
  title?: string;
  subtitle?: string;
  initialParams?: {
    K?: number;
    T?: number;
    zeta?: number;
    wn?: number;
    gain?: number;
    zeroLoc?: number;
    paramA?: number;
    kp?: number;
    ki?: number;
    kd?: number;
    tau?: number;
    alpha?: number;
    beta?: number;
  };
  feasibleRegion?: FeasibleRegionSpec;
  targetHotspotId?: 'tr' | 'tp' | 'mp' | 'ts';
  allowSubmit?: boolean;
  submitLabel?: string;
  showBode?: boolean;
  showNyquist?: boolean;
  lockFreqView?: 'bode' | 'nyquist';
  hideMargins?: boolean;
  plantTemplate?: 'integrator_first_order' | 'routh_param_t_lead';
  plantNumerator?: number[];
  plantDenominator?: number[];
  controllerKind?: 'pid' | 'lead' | 'lag';
  minPhaseMarginDeg?: number;
  gainRange?: [number, number, number];
  settlingBandRatio?: number;
  timeHorizonSec?: number;
  outputLabel?: string;
  initialShipMode?: StaticShipCruiseMode;
  compactMobile?: boolean;
  intuitiveLabels?: boolean;
}

export interface ControlStageLabLiveSummary {
  scene: ControlStageLabScene;
  params: Record<string, number>;
  staticShipCruise?: {
    mode: StaticShipCruiseMode;
    K: number;
    windDisturbanceD: number;
    coeffA: number;
    noiseStepDn: number;
    actualSteadySpeed: number;
    windExtraDrop: number;
    noiseAbsDeltaU: number;
    windConstraintMet: boolean;
    noiseConstraintMet: boolean;
  };
  metrics: {
    riseTimeSec: number | null;
    peakTimeSec: number | null;
    overshootPct: number | null;
    settlingTimeSec: number | null;
    phaseMarginDeg: number | null;
    gainMarginDb?: number | null;
    asymptoticallyStable?: boolean;
    feasibleSatisfied?: boolean;
  };
}

export interface ControlStageLabProps {
  config: ControlStageLabConfig;
  beatPlotState?: Record<string, unknown> | null;
  role?: 'teacher' | 'student' | 'guest' | 'replay';
  canSubmit?: boolean;
  submitted?: boolean;
  revealReference?: boolean;
  hotspotBuckets?: ClassroomHotspotBucket[];
  scatterPoints?: ClassroomParamScatterPoint[];
  onSubmitPayload?: (payload: Record<string, string>) => void | Promise<void>;
  onLiveStateChange?: (summary: ControlStageLabLiveSummary) => void;
}

const DEFAULT_FEASIBLE: FeasibleRegionSpec = {
  maxOvershootPercent: 16.3,
  maxSettlingTimeSec: 2.0,
  minZeta: 0.5,
  minSigma: 2.0,
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function fmt(v: number | null | undefined, digits = 2, suffix = ''): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return `${v.toFixed(digits)}${suffix}`;
}

export interface ControlStageLabParams {
  K: number;
  T: number;
  zeta: number;
  wn: number;
  gain: number;
  zeroLoc?: number;
  paramA?: number;
  kp?: number;
  ki?: number;
  kd?: number;
  tau?: number;
  alpha?: number;
  beta?: number;
  shipCruise?: Partial<ShipCruiseControlState>;
}

/**
 * Pure request builder translating declarative scene + UI parameters into a
 * canonical Rust/WASM `ControlAnalysisRequest`.
 * Note: Rust `gain` structure expects parameter key `k` (NOT `gain`).
 */
export function buildControlStageLabRequest(
  scene: ControlStageLabScene,
  params: ControlStageLabParams,
  feasible?: FeasibleRegionSpec,
  config?: Pick<
    ControlStageLabConfig,
    'plantNumerator' | 'plantDenominator' | 'plantTemplate' | 'controllerKind' | 'gainRange' | 'settlingBandRatio' | 'timeHorizonSec' | 'initialShipMode'
  >,
): ControlAnalysisRequest {
  if (scene === 'ship_cruise_static_lab') {
    const mode = params.shipCruise?.mode ?? config?.initialShipMode ?? 'prop_negative';
    const k = clamp(params.shipCruise?.feedbackGainK ?? params.K ?? 4.5, 0, 20);
    const windD = params.shipCruise?.windDisturbanceD ?? -1.0;
    const actualA = params.shipCruise?.actualCoeffA ?? 2.0;
    const dn = params.shipCruise?.noiseStepDn ?? 0.2;
    const biasN = params.shipCruise?.constantBiasN ?? 0.0;
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-ship-cruise-static-lab',
      plant: {
        numerator: [1],
        denominator: [1, 1],
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
      outputs: ['static_ship_cruise'],
      feedbackMode: 'open_loop',
      timeRange: { start: 0, end: 1, samples: 8 },
      frequencyRange: { min: 0.1, max: 1, samples: 8 },
      rootLocus: { minGain: 0, maxGain: 1, samples: 2, currentGain: 1 },
      staticShipCruise: {
        mode,
        targetSpeedKnots: 10.0,
        nominalCoeffA: 2.0,
        actualCoeffA: actualA,
        windDisturbanceD: windD,
        measuredDisturbanceDHat: windD,
        feedbackGainK: k,
        noiseStepDn: dn,
        constantBiasN: biasN,
        windDropLimit: 0.1,
        noiseDuLimit: 1.2,
      },
    };
  }
  if (scene === 'first_order_anchor') {
    const K = clamp(params.K, 0.2, 5.0);
    const T = clamp(params.T, 0.2, 6.0);
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-first-order-anchor',
      plant: {
        numerator: [Number(K.toFixed(4))],
        denominator: [Number(T.toFixed(4)), 1],
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
      outputs: ['step_response', 'root_locus'],
      feedbackMode: 'open_loop',
      includeTeachingAnnotations: true,
      settlingBandRatio: 0.02,
      timeRange: { start: 0, end: 16, samples: 200 },
      frequencyRange: { min: 0.1, max: 20, samples: 48 },
      rootLocus: { minGain: 0.1, maxGain: 2, samples: 8, currentGain: 1 },
    };
  }

  if (scene === 'three_domain_ship') {
    const minG = config?.gainRange?.[0] ?? 0.1;
    const maxG = config?.gainRange?.[1] ?? 8.0;
    const k = Number(clamp(params.gain, minG, Math.max(8.0, maxG)).toFixed(3));
    const horizon = config?.timeHorizonSec ?? 14;
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-three-domain-ship',
      plant: {
        numerator: config?.plantNumerator ?? [1],
        denominator: config?.plantDenominator ?? [1.2, 1, 0],
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k }, label: 'K' }],
      outputs: ['step_response', 'root_locus', 'magnitude', 'phase'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: config?.settlingBandRatio ?? 0.02,
      timeRange: { start: 0, end: horizon, samples: Math.max(220, Math.round(horizon * 25) + 1) },
      frequencyRange: { min: 0.05, max: 30, samples: 120 },
      rootLocus: { minGain: 0.05, maxGain: Math.max(10, maxG * 1.2), samples: 100, currentGain: k },
    };
  }

  if (scene === 'pole_zero_explorer') {
    const zeta = clamp(params.zeta, 0.12, 1.6);
    const wn = clamp(params.wn, 1.0, 6.0);
    const z = clamp(params.zeroLoc ?? 3.0, 0.45, 14.0);
    // H(s) = (wn^2 / z) * (s + z) / (s^2 + 2*zeta*wn*s + wn^2), unity DC gain with adjustable LHP zero at s = -z
    const wn2 = wn * wn;
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-pole-zero-explorer',
      plant: {
        numerator: [Number((wn2 / z).toFixed(6)), Number(wn2.toFixed(6))],
        denominator: [1, Number((2 * zeta * wn).toFixed(6)), Number(wn2.toFixed(6))],
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
      outputs: ['step_response', 'root_locus'],
      feedbackMode: 'open_loop',
      includeTeachingAnnotations: true,
      settlingBandRatio: 0.02,
      timeRange: { start: 0, end: 10, samples: 220 },
      frequencyRange: { min: 0.1, max: 30, samples: 48 },
      rootLocus: { minGain: 0.1, maxGain: 2, samples: 8, currentGain: 1 },
    };
  }

  if (scene === 'bode_nyquist_lab') {
    const minG = config?.gainRange?.[0] ?? 0.2;
    const maxG = config?.gainRange?.[1] ?? 12.0;
    const k = Number(clamp(params.gain, minG, Math.max(12.0, maxG)).toFixed(3));
    const horizon = config?.timeHorizonSec ?? 14;
    const T = Number(clamp(params.T, 0.2, 3.0).toFixed(3));
    // Default 3rd-order plant G(s) = 1 / [s(Ts+1)(0.25s+1)], or 2nd-order integrator+lag G(s) = K / [s(Ts+1)]
    const defaultDen =
      config?.plantTemplate === 'integrator_first_order'
        ? [Number(T.toFixed(5)), 1, 0]
        : [Number((0.25 * T).toFixed(5)), Number((T + 0.25).toFixed(5)), 1, 0];
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-bode-nyquist-lab',
      plant: {
        numerator: config?.plantNumerator ?? [1],
        denominator: config?.plantDenominator ?? defaultDen,
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k }, label: 'K' }],
      outputs: ['step_response', 'magnitude', 'phase', 'nyquist', 'root_locus'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: config?.settlingBandRatio ?? 0.02,
      timeRange: { start: 0, end: horizon, samples: Math.max(220, Math.round(horizon * 25) + 1) },
      frequencyRange:
        config?.plantTemplate === 'integrator_first_order'
          ? { min: 0.04, max: 50, samples: 160 }
          : { min: 0.05, max: 50, samples: 160 },
      nyquist:
        config?.plantTemplate === 'integrator_first_order'
          ? { mode: 'half', samplingMode: 'adaptive' }
          : { mode: 'full', samplingMode: 'adaptive' },
      rootLocus: { minGain: 0.05, maxGain: Math.max(14, maxG * 1.15), samples: 80, currentGain: k },
    };
  }

  if (scene === 'routh_stability_lab') {
    const maxG = config?.gainRange?.[1] ?? 14.0;
    const k = Number(clamp(params.gain, 0.1, Math.max(14.0, maxG)).toFixed(6));
    if (config?.plantTemplate === 'routh_param_t_lead') {
      const tConst = Number(clamp(params.T ?? 1.5, 0.8, 5.0).toFixed(3));
      return {
        runtimeMode: 'analysis',
        caseId: 'classroom-routh-param-t-lead-lab',
        plant: {
          numerator: config?.plantNumerator ?? [1, 1],
          denominator:
            config?.plantDenominator ?? [Number((2 * tConst).toFixed(4)), Number((tConst + 2).toFixed(4)), 1, 0],
          coefficientOrder: 'descending',
        },
        structures: [{ kind: 'gain', enabled: true, params: { k }, label: 'K' }],
        outputs: ['step_response'],
        feedbackMode: 'unity_feedback',
        includeTeachingAnnotations: true,
        settlingBandRatio: config?.settlingBandRatio ?? 0.02,
        timeRange: {
          start: 0,
          end: config?.timeHorizonSec ?? 20,
          samples: Math.max(240, Math.round((config?.timeHorizonSec ?? 20) * 20) + 1),
        },
        frequencyRange: { min: 0.05, max: 30, samples: 16 },
        rootLocus: { minGain: 0.05, maxGain: Math.max(12, maxG * 1.15), samples: 8, currentGain: k },
      };
    }
    const a = Number(clamp(params.paramA ?? 2.0, 0.5, 6.0).toFixed(3));
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-routh-stability-lab',
      plant: {
        numerator: config?.plantNumerator ?? [1],
        denominator: config?.plantDenominator ?? [1, Number((1 + a).toFixed(4)), a, 0],
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k }, label: 'K' }],
      outputs: ['step_response', 'root_locus', 'magnitude', 'phase'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: config?.settlingBandRatio ?? 0.02,
      timeRange: {
        start: 0,
        end: config?.timeHorizonSec ?? 16,
        samples: Math.max(220, Math.round((config?.timeHorizonSec ?? 16) * 20) + 1),
      },
      frequencyRange: { min: 0.05, max: 30, samples: 100 },
      rootLocus: { minGain: 0.05, maxGain: Math.max(16, maxG * 1.15), samples: 120, currentGain: k },
    };
  }

  if (scene === 'root_locus_lab') {
    const maxG = config?.gainRange?.[1] ?? 14.0;
    const k = Number(clamp(params.gain, 0.1, Math.max(14.0, maxG)).toFixed(6));
    const z = params.zeroLoc;
    // If zeroLoc is explicitly configured, add open-loop zero (s + z)/z so DC gain stays consistent
    const baseNum = config?.plantNumerator ?? (typeof z === 'number' ? [Number((1 / z).toFixed(5)), 1] : [1]);
    const baseDen = config?.plantDenominator ?? [1, 3, 2, 0];
    return {
      runtimeMode: 'analysis',
      caseId: 'classroom-root-locus-lab',
      plant: {
        numerator: baseNum,
        denominator: baseDen,
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k }, label: 'K' }],
      outputs: ['step_response', 'root_locus', 'magnitude', 'phase'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: config?.settlingBandRatio ?? 0.02,
      timeRange: {
        start: 0,
        end: config?.timeHorizonSec ?? 12,
        samples: Math.max(240, Math.round((config?.timeHorizonSec ?? 12) * 50) + 1),
      },
      frequencyRange: { min: 0.05, max: 30, samples: 100 },
      rootLocus: { minGain: 0.05, maxGain: Math.max(16, maxG * 1.1), samples: 120, currentGain: k },
    };
  }

  if (scene === 'compensator_design_lab') {
    const mode = config?.controllerKind ?? 'lead';
    const plantNum = config?.plantNumerator ?? [1];
    const plantDen = config?.plantDenominator ?? [1.2, 1, 0];

    const structure: StructureSpec =
      mode === 'pid'
        ? {
            kind: 'pid',
            enabled: true,
            params: {
              kp: Number(clamp(params.kp ?? 2.0, 0.2, 10.0).toFixed(3)),
              ki: Number(clamp(params.ki ?? 0.2, 0.0, 3.0).toFixed(3)),
              kd: Number(clamp(params.kd ?? 0.6, 0.0, 4.0).toFixed(3)),
              tf: 0.05,
            },
            label: 'PID',
          }
        : mode === 'lag'
          ? {
              kind: 'lag',
              enabled: true,
              params: {
                k: Number(clamp(params.gain, 0.4, 12.0).toFixed(3)),
                tau: Number(clamp(params.tau ?? 1.5, 0.2, 6.0).toFixed(3)),
                beta: Number(clamp(params.beta ?? 4.0, 1.2, 10.0).toFixed(3)),
              },
              label: 'Lag',
            }
          : {
              kind: 'lead',
              enabled: true,
              params: {
                k: Number(clamp(params.gain, 0.4, 12.0).toFixed(3)),
                tau: Number(clamp(params.tau ?? 0.7, 0.1, 3.0).toFixed(3)),
                alpha: Number(clamp(params.alpha ?? 0.25, 0.08, 0.95).toFixed(3)),
              },
              label: 'Lead',
            };

    return {
      runtimeMode: 'analysis',
      caseId: `classroom-compensator-${mode}`,
      plant: {
        numerator: plantNum,
        denominator: plantDen,
        coefficientOrder: 'descending',
      },
      structures: [structure],
      outputs: ['step_response', 'magnitude', 'phase', 'root_locus'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: 0.02,
      timeRange: { start: 0, end: 12, samples: 220 },
      frequencyRange: { min: 0.05, max: 50, samples: 140 },
      rootLocus: { minGain: 0.1, maxGain: 12, samples: 60, currentGain: 1 },
    };
  }

  const zeta = clamp(params.zeta, 0, 2.0);
  const wn = clamp(params.wn, 0.6, 8.0);
  const target = feasible ?? DEFAULT_FEASIBLE;
  const horizon = scene === 'curve_hotspot_quiz' ? 6 : 10;

  return {
    runtimeMode: 'analysis',
    caseId: `classroom-${scene}`,
    plant: {
      numerator: [Number((wn * wn).toFixed(6))],
      denominator: [1, Number((2 * zeta * wn).toFixed(6)), Number((wn * wn).toFixed(6))],
      coefficientOrder: 'descending',
    },
    structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
    outputs: ['step_response', 'root_locus'],
    feedbackMode: 'open_loop',
    includeTeachingAnnotations: true,
    settlingBandRatio: 0.02,
    timeRange: { start: 0, end: horizon, samples: 220 },
    frequencyRange: { min: 0.1, max: 30, samples: 48 },
    rootLocus: { minGain: 0.1, maxGain: 2, samples: 8, currentGain: 1 },
    feasibleRegion: {
      zetaMin: target.minZeta,
      sigmaMin: target.minSigma,
      mpRatio: target.maxOvershootPercent / 100,
      settlingTime: target.maxSettlingTimeSec,
    },
  };
}

export function dampingRegimeLabel(zeta: number): { label: string; tone: 'unstable' | 'accent' | 'stable' | 'amber' } {
  if (zeta < 0.005) return { label: '无阻尼持续振荡 (ζ = 0)', tone: 'unstable' };
  if (zeta < 0.995) return { label: '欠阻尼衰减振荡 (0 < ζ < 1)', tone: 'accent' };
  if (zeta <= 1.005) return { label: '临界阻尼最快无超调 (ζ = 1)', tone: 'stable' };
  return { label: '过阻尼单调缓慢 (ζ > 1)', tone: 'amber' };
}

function buildPolyline(
  points: Array<{ x: number; y: number }>,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): string {
  return points.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
}

function clientToSvgCoords(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  fallbackW: number,
  fallbackH: number,
): { x: number; y: number } {
  const ctm = svg.getScreenCTM();
  if (ctm) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const local = pt.matrixTransform(ctm.inverse());
    if (Number.isFinite(local.x) && Number.isFinite(local.y)) {
      return { x: local.x, y: local.y };
    }
  }
  const rect = svg.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * fallbackW,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * fallbackH,
  };
}

type StabilityStatus = 'stable' | 'marginal' | 'unstable';

export function classifyStabilityStatus(result: ControlAnalysisResult | null): StabilityStatus {
  const poles = result?.teachingAnnotations?.closedLoopPoles ?? result?.rootLocus?.currentPoles ?? [];
  const finiteRe = poles.map((p) => p.re).filter((v) => Number.isFinite(v));
  const maxRe = finiteRe.length > 0 ? Math.max(...finiteRe) : null;
  if (result?.teachingAnnotations?.asymptoticallyStable === true && (maxRe == null || maxRe < 0)) {
    return 'stable';
  }
  if (maxRe != null) {
    if (Math.abs(maxRe) <= 1e-6) return 'marginal';
    return maxRe > 0 ? 'unstable' : 'stable';
  }
  return result?.teachingAnnotations?.asymptoticallyStable === false ? 'unstable' : 'stable';
}

export function StepResponseSvg({
  result,
  scene,
  K,
  T,
  selectedHotspot,
  onSelectHotspot,
  hotspotBuckets,
  revealReference,
  targetHotspotId,
  outputLabel,
  settlingBandPct = 2,
  intuitiveLabels = false,
}: {
  result: ControlAnalysisResult | null;
  scene: ControlStageLabScene;
  K: number;
  T: number;
  selectedHotspot: { x: number; y: number; regionId: string } | null;
  onSelectHotspot?: (pt: { x: number; y: number; regionId: string }) => void;
  hotspotBuckets?: ClassroomHotspotBucket[];
  revealReference?: boolean;
  targetHotspotId?: 'tr' | 'tp' | 'mp' | 'ts';
  outputLabel?: string;
  settlingBandPct?: number;
  intuitiveLabels?: boolean;
}) {
  const W = 620;
  const H = 360;
  const padL = 62;
  const padR = 26;
  const padT = 32;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const series = useMemo(() => result?.stepResponse?.points ?? [], [result?.stepResponse?.points]);
  const ann = result?.teachingAnnotations;
  const stabilityStatus = classifyStabilityStatus(result);
  const isUnstable = stabilityStatus === 'unstable';
  const isMarginal = stabilityStatus === 'marginal';
  const tMax = series.length > 0 ? Math.max(1, series[series.length - 1]!.x) : scene === 'first_order_anchor' ? 16 : 10;
  const steadyRef = scene === 'first_order_anchor' ? K : 1;
  // Keep vertical axis stable during slider drags so curve amplitude changes are immediately legible
  const yMax =
    scene === 'first_order_anchor'
      ? 3.4
      : scene === 'routh_stability_lab'
        ? 2.8
        : scene === 'root_locus_lab' && isUnstable
          ? 2.6
          : 2.2;
  const yMin =
    scene === 'routh_stability_lab'
      ? -0.6
      : scene === 'root_locus_lab' && isUnstable
        ? -0.8
        : 0;
  const isClipped = series.some((p) => p.y > yMax || p.y < yMin);

  const mapX = useCallback((t: number) => padL + (clamp(t, 0, tMax) / tMax) * plotW, [padL, plotW, tMax]);
  const mapY = useCallback(
    (y: number) => padT + (1 - (clamp(y, yMin, yMax) - yMin) / Math.max(0.001, yMax - yMin)) * plotH,
    [padT, plotH, yMin, yMax],
  );

  const curvePath = useMemo(() => {
    if (series.length < 2) return '';
    return series
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
      .join(' ');
  }, [series, mapX, mapY]);

  const envUpperPoints = ann?.envelopeUpper ?? [];
  const envLowerPoints = ann?.envelopeLower ?? [];
  const peakValue = series.length > 0
    ? series.reduce((acc, p) => Math.max(acc, p.y), steadyRef)
    : null;

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (scene !== 'curve_hotspot_quiz' || !onSelectHotspot) return;
    const { x: svgX, y: svgY } = clientToSvgCoords(event.currentTarget, event.clientX, event.clientY, W, H);
    const normX = clamp((svgX - padL) / plotW, 0, 1);
    const normY = clamp((svgY - padT) / plotH, 0, 1);
    const clickedT = normX * tMax;
    const clickedY = yMin + (1 - normY) * (yMax - yMin);

    const tr = ann?.firstCrossingRiseTimeSec ?? result?.metrics.riseTimeSec ?? 1.2;
    const tp = result?.metrics.peakTimeSec ?? 1.8;
    const ts = result?.metrics.settlingTimeSec ?? 3.6;
    const peakY = peakValue ?? 1.25;

    const candidates: Array<{ id: 'tr' | 'tp' | 'mp' | 'ts'; tx: number; ty: number }> = [
      { id: 'tr', tx: tr, ty: steadyRef },
      { id: 'tp', tx: tp, ty: peakY },
      { id: 'mp', tx: tp, ty: steadyRef + (peakY - steadyRef) * 0.55 },
      { id: 'ts', tx: ts, ty: steadyRef },
    ];

    let bestId = 'other';
    let bestDist = Infinity;
    for (const c of candidates) {
      const dx = (mapX(c.tx) - svgX) / plotW;
      const dy = (mapY(c.ty) - svgY) / plotH;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        bestId = d < 0.14 ? c.id : 'other';
      }
    }

    onSelectHotspot({ x: Number(clickedT.toFixed(2)), y: Number(clickedY.toFixed(2)), regionId: bestId });
  };

  const tr = intuitiveLabels
    ? (result?.metrics.riseTimeSec ?? ann?.firstCrossingRiseTimeSec ?? null)
    : (ann?.firstCrossingRiseTimeSec ?? result?.metrics.riseTimeSec ?? null);
  const tp = result?.metrics.peakTimeSec ?? null;
  const ts = result?.metrics.settlingTimeSec ?? null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      onClick={handleClick}
      className={`h-full w-full ${scene === 'curve_hotspot_quiz' ? 'cursor-crosshair' : ''}`}
      role="img"
      aria-label="时域阶跃响应波形"
    >
      {/* Full-canvas hit target for crisp hotspot clicking */}
      <rect x={0} y={0} width={W} height={H} fill="transparent" />
      {/* Coordinate grid */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
        const y = padT + frac * plotH;
        const val = yMax - frac * (yMax - yMin);
        return (
          <g key={`gy-${frac}`}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--stage-grid-major)" strokeWidth="1" />
            <text x={padL - 10} y={y + 6} textAnchor="end" fontSize="16" fontWeight="600" fill="var(--stage-ink-muted)">
              {val.toFixed(1)}
            </text>
          </g>
        );
      })}
      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
        const x = padL + frac * plotW;
        const val = frac * tMax;
        return (
          <g key={`gx-${frac}`}>
            <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="var(--stage-grid-major)" strokeWidth="1" />
            <text x={x} y={H - padB + 24} textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--stage-ink-muted)">
              {val.toFixed(1)}s
            </text>
          </g>
        );
      })}

      {/* Axes */}
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="var(--stage-border-strong)" strokeWidth="2" />
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="var(--stage-border-strong)" strokeWidth="2" />
      <text x={W - padR} y={H - 5} textAnchor="end" fontSize="17" fontWeight="700" fill="var(--stage-ink)">
        时间 t (s)
      </text>
      <text x={padL + 8} y={padT - 8} fontSize="17" fontWeight="700" fill="var(--stage-ink)">
        {outputLabel ?? '输出 c(t)'}
      </text>

      {/* ±2% tolerance band */}
      {ann && (
        <rect
          x={padL}
          y={mapY(ann.toleranceUpper)}
          width={plotW}
          height={Math.max(3, mapY(ann.toleranceLower) - mapY(ann.toleranceUpper))}
          fill="var(--stage-stable-soft)"
        />
      )}

      {/* Steady-state reference line */}
      <line
        x1={padL}
        y1={mapY(steadyRef)}
        x2={W - padR}
        y2={mapY(steadyRef)}
        stroke="var(--stage-ink-subtle)"
        strokeDasharray="6 5"
        strokeWidth="1.5"
      />

      {/* Second-order decay envelope */}
      {envUpperPoints.length > 2 && (
        <>
          <polyline
            fill="none"
            stroke="var(--stage-amber)"
            strokeOpacity="0.6"
            strokeDasharray="5 4"
            strokeWidth="1.8"
            points={buildPolyline(envUpperPoints, mapX, mapY)}
          />
          <polyline
            fill="none"
            stroke="var(--stage-amber)"
            strokeOpacity="0.6"
            strokeDasharray="5 4"
            strokeWidth="1.8"
            points={buildPolyline(envLowerPoints, mapX, mapY)}
          />
        </>
      )}

      {/* Main Rust/WASM step response curve — flicker-free live morph */}
      {curvePath && (
        <path
          data-testid="step-response-curve-path"
          d={curvePath}
          fill="none"
          stroke="var(--stage-accent)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {isUnstable && (
        <g>
          <rect x={W - padR - 196} y={padT + 4} width="190" height={isClipped ? '50' : '32'} rx="8" fill="var(--stage-surface)" stroke="var(--stage-unstable)" strokeWidth="2" />
          <rect x={W - padR - 196} y={padT + 4} width="190" height={isClipped ? '50' : '32'} rx="8" fill="var(--stage-unstable-soft)" />
          <text x={W - padR - 101} y={padT + 25} textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-unstable)">
            系统发散失稳
          </text>
          {isClipped && (
            <text x={W - padR - 101} y={padT + 44} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--stage-unstable)">
              幅值已超出纵轴显示范围
            </text>
          )}
        </g>
      )}
      {isMarginal && (
        <g>
          <rect x={W - padR - 208} y={padT + 4} width="202" height="32" rx="8" fill="var(--stage-surface)" stroke="var(--stage-amber, #d97706)" strokeWidth="2" />
          <rect x={W - padR - 208} y={padT + 4} width="202" height="32" rx="8" fill="var(--stage-amber-soft, rgba(217,119,6,0.14))" />
          <text x={W - padR - 107} y={padT + 25} textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-amber, #d97706)">
            临界等幅振荡 (Re=0)
          </text>
        </g>
      )}

      {/* First-order 63.2% anchor + 4T markers */}
      {scene === 'first_order_anchor' && ann?.anchor632TimeSec != null && ann.anchor632Value != null && (
        <g>
          <line
            x1={mapX(ann.anchor632TimeSec)}
            y1={mapY(ann.anchor632Value)}
            x2={mapX(ann.anchor632TimeSec)}
            y2={H - padB}
            stroke="var(--stage-amber)"
            strokeDasharray="4 3"
            strokeWidth="2"
          />
          <line
            x1={padL}
            y1={mapY(ann.anchor632Value)}
            x2={mapX(ann.anchor632TimeSec)}
            y2={mapY(ann.anchor632Value)}
            stroke="var(--stage-amber)"
            strokeDasharray="4 3"
            strokeWidth="2"
          />
          <circle
            cx={mapX(ann.anchor632TimeSec)}
            cy={mapY(ann.anchor632Value)}
            r="7"
            fill="var(--stage-amber)"
            stroke="var(--stage-surface)"
            strokeWidth="2.5"
          />
          <rect
            x={Math.min(W - padR - 188, mapX(ann.anchor632TimeSec) + 10)}
            y={Math.max(padT + 4, mapY(ann.anchor632Value) - 28)}
            width="180"
            height="28"
            rx="7"
            fill="var(--stage-surface)"
            stroke="var(--stage-amber-border)"
          />
          <text
            x={Math.min(W - padR - 178, mapX(ann.anchor632TimeSec) + 20)}
            y={Math.max(padT + 23, mapY(ann.anchor632Value) - 9)}
            fontSize="14"
            fontWeight="700"
            fill="var(--stage-amber)"
          >
            t=T ({T.toFixed(1)}s): 63.2%
          </text>
          {T * 4 <= tMax && (
            <g>
              <line
                x1={mapX(T * 4)}
                y1={mapY(K * 0.98)}
                x2={mapX(T * 4)}
                y2={H - padB}
                stroke="var(--stage-stable)"
                strokeDasharray="3 3"
                strokeWidth="1.8"
              />
              <text x={mapX(T * 4) - 6} y={H - padB - 10} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-stable)">
                ts ≈ 4T = {(T * 4).toFixed(1)}s
              </text>
            </g>
          )}
        </g>
      )}

      {/* Second-order / Ship rulers for tr, tp, Mp, ts */}
      {scene !== 'first_order_anchor' && (scene !== 'curve_hotspot_quiz' || revealReference) && stabilityStatus === 'stable' && (
        <g>
          {tr != null && tr <= tMax && (
            <g>
              <line x1={mapX(tr)} y1={mapY(steadyRef)} x2={mapX(tr)} y2={H - padB} stroke="var(--stage-violet)" strokeDasharray="3 3" strokeWidth="1.8" />
              <circle cx={mapX(tr)} cy={mapY(steadyRef)} r="5" fill="var(--stage-violet)" />
              <text x={Math.max(padL + 6, mapX(tr) - 6)} y={H - padB - 8} textAnchor={mapX(tr) > padL + 85 ? 'end' : 'start'} fontSize="14" fontWeight="700" fill="var(--stage-violet)">
                {intuitiveLabels ? `上升=${tr.toFixed(2)}s` : `tr=${tr.toFixed(2)}s`}
              </text>
            </g>
          )}
          {tp != null && peakValue != null && tp <= tMax && peakValue > steadyRef * 1.01 && (
            <g>
              <line x1={mapX(tp)} y1={mapY(peakValue)} x2={mapX(tp)} y2={mapY(steadyRef)} stroke="var(--stage-unstable)" strokeWidth="2.5" />
              <circle cx={mapX(tp)} cy={mapY(peakValue)} r="6" fill="var(--stage-unstable)" stroke="var(--stage-surface)" strokeWidth="2" />
              <text x={Math.min(W - padR - (intuitiveLabels ? 205 : 175), mapX(tp) + 10)} y={Math.max(padT + 18, mapY(peakValue) + 5)} fontSize="14" fontWeight="700" fill="var(--stage-unstable)">
                {intuitiveLabels
                  ? `峰值=${tp.toFixed(2)}s · 冲过头=${fmt(result?.metrics.overshootPct, 1, '%')}`
                  : `tp=${tp.toFixed(2)}s · Mp=${fmt(result?.metrics.overshootPct, 1, '%')}`}
              </text>
            </g>
          )}
          {ts != null && ts <= tMax && (
            <g>
              <line x1={mapX(ts)} y1={mapY(ann?.toleranceUpper ?? steadyRef)} x2={mapX(ts)} y2={H - padB} stroke="var(--stage-stable)" strokeDasharray="4 3" strokeWidth="2" />
              <circle cx={mapX(ts)} cy={mapY(steadyRef)} r="5" fill="var(--stage-stable)" />
              <text x={Math.min(W - padR - (intuitiveLabels ? 150 : 128), mapX(ts) + 8)} y={H - padB - 24} fontSize="14" fontWeight="700" fill="var(--stage-stable)">
                {intuitiveLabels ? `落稳(±${settlingBandPct}%)=${ts.toFixed(2)}s` : `ts(±${settlingBandPct}%)` + `=${ts.toFixed(2)}s`}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Hotspot quiz: reference ring on reveal */}
      {scene === 'curve_hotspot_quiz' && revealReference && targetHotspotId && (
        (() => {
          const targetCoords =
            targetHotspotId === 'tr' && tr != null
              ? { tx: tr, ty: steadyRef, label: '正确位置：上升时间 tr' }
              : targetHotspotId === 'tp' && tp != null && peakValue != null
                ? { tx: tp, ty: peakValue, label: '正确位置：峰值时间 tp' }
                : targetHotspotId === 'mp' && tp != null && peakValue != null
                  ? { tx: tp, ty: (steadyRef + peakValue) / 2, label: '正确位置：超调量高度 Mp' }
                  : ts != null
                    ? { tx: ts, ty: steadyRef, label: '正确位置：调节时间 ts' }
                    : null;
          if (!targetCoords) return null;
          return (
            <g>
              <circle
                cx={mapX(targetCoords.tx)}
                cy={mapY(targetCoords.ty)}
                r="17"
                fill="var(--stage-stable-soft)"
                stroke="var(--stage-stable)"
                strokeWidth="2.8"
              />
              <text
                x={Math.min(W - padR - 180, mapX(targetCoords.tx) + 22)}
                y={Math.max(padT + 20, mapY(targetCoords.ty) - 6)}
                fontSize="14.5"
                fontWeight="700"
                fill="var(--stage-stable)"
              >
                {targetCoords.label}
              </text>
            </g>
          );
        })()
      )}

      {/* Hotspot quiz: class heatmap buckets */}
      {scene === 'curve_hotspot_quiz' && hotspotBuckets && hotspotBuckets.length > 0 && (
        <g>
          {hotspotBuckets.map((bucket, idx) => (
            <g key={`${bucket.regionId}-${idx}`}>
              <circle
                cx={mapX(bucket.x)}
                cy={mapY(bucket.y)}
                r={Math.min(28, 10 + bucket.count * 2.4)}
                fill="var(--stage-amber)"
                fillOpacity="0.28"
                stroke="var(--stage-amber)"
                strokeWidth="1.8"
              />
              <text
                x={mapX(bucket.x)}
                y={mapY(bucket.y) + 5}
                textAnchor="middle"
                fontSize="13.5"
                fontWeight="700"
                fill="var(--stage-ink-strong)"
              >
                {bucket.count}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Student's own clicked marker */}
      {scene === 'curve_hotspot_quiz' && selectedHotspot && (
        <g>
          <circle
            cx={mapX(selectedHotspot.x)}
            cy={mapY(selectedHotspot.y)}
            r="10"
            fill="var(--stage-accent-soft)"
            stroke="var(--stage-accent)"
            strokeWidth="2.8"
          />
          <circle cx={mapX(selectedHotspot.x)} cy={mapY(selectedHotspot.y)} r="4" fill="var(--stage-accent)" />
        </g>
      )}
    </svg>
  );
}

/**
 * Interactive s-plane canvas with directly draggable conjugate pole handles,
 * optional shaded feasible region wedge, and live class scatter overlay.
 */
export function SPlaneInteractiveSvg({
  result,
  zeta,
  wn,
  draggable,
  intuitiveLabels = false,
  feasible,
  scatterPoints,
  onDragPole,
}: {
  result: ControlAnalysisResult | null;
  zeta: number;
  wn: number;
  draggable: boolean;
  intuitiveLabels?: boolean;
  feasible?: FeasibleRegionSpec;
  scatterPoints?: ClassroomParamScatterPoint[];
  onDragPole?: (nextZeta: number, nextWn: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const W = 340;
  const H = 320;
  const { reMin, reMax, imMax } = useMemo(() => {
    if (draggable) {
      return { reMin: -6.5, reMax: 1.5, imMax: 6.5 };
    }
    const pts: ComplexPoint[] = [
      ...(result?.teachingAnnotations?.closedLoopPoles ?? []),
      ...(result?.rootLocus?.currentPoles ?? []),
      ...(result?.rootLocus?.openLoopPoles ?? []),
      ...(result?.rootLocus?.openLoopZeros ?? []),
      ...(result?.rootLocus?.branches?.flat() ?? []),
    ];
    let minRe = -6.5;
    let maxRe = 1.5;
    let maxAbsIm = 6.5;
    for (const p of pts) {
      if (Number.isFinite(p.re)) {
        minRe = Math.min(minRe, p.re - 0.8);
        maxRe = Math.max(maxRe, p.re + 0.5);
      }
      if (Number.isFinite(p.im)) {
        maxAbsIm = Math.max(maxAbsIm, Math.abs(p.im) + 0.6);
      }
    }
    return {
      reMin: Math.max(-11.5, minRe),
      reMax: Math.min(3.0, maxRe),
      imMax: Math.min(10.0, maxAbsIm),
    };
  }, [draggable, result]);

  const mapRe = useCallback((re: number) => 24 + ((clamp(re, reMin, reMax) - reMin) / (reMax - reMin)) * (W - 48), [reMin, reMax]);
  const mapIm = useCallback((im: number) => H / 2 - (clamp(im, -imMax, imMax) / imMax) * (H / 2 - 28), [imMax]);
  const invRe = useCallback((x: number) => reMin + ((x - 24) / (W - 48)) * (reMax - reMin), [reMin, reMax]);
  const invIm = useCallback((y: number) => ((H / 2 - y) / (H / 2 - 28)) * imMax, [imMax]);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!draggable || !onDragPole || !svgRef.current) return;
      const { x: svgX, y: svgY } = clientToSvgCoords(svgRef.current, clientX, clientY, W, H);
      const re = clamp(invRe(svgX), -5.8, -0.02);
      const im = Math.abs(clamp(invIm(svgY), -5.8, 5.8));
      const sigma = Math.abs(re);
      const nextWn = clamp(Math.hypot(sigma, im), 0.8, 6.5);
      const nextZeta = clamp(sigma / nextWn, 0.0, 1.4);
      onDragPole(Number(nextZeta.toFixed(2)), Number(nextWn.toFixed(2)));
    },
    [draggable, invIm, invRe, onDragPole],
  );

  const poles = result?.teachingAnnotations?.closedLoopPoles ?? result?.rootLocus?.currentPoles ?? [];
  const originX = mapRe(0);
  const originY = mapIm(0);

  const feasiblePolygon = useMemo(() => {
    if (!feasible) return null;
    const minSigma = feasible.minSigma;
    const theta = Math.acos(clamp(feasible.minZeta, 0.05, 0.99));
    const slope = Math.tan(theta);
    const reLeft = reMin;
    const yAtSigmaTop = Math.min(imMax, minSigma * slope);
    const yAtLeftTop = Math.min(imMax, Math.abs(reLeft) * slope);
    const pts = [
      [mapRe(-minSigma), mapIm(yAtSigmaTop)],
      [mapRe(reLeft), mapIm(yAtLeftTop)],
      [mapRe(reLeft), mapIm(-yAtLeftTop)],
      [mapRe(-minSigma), mapIm(-yAtSigmaTop)],
    ];
    return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  }, [feasible, imMax, mapIm, mapRe, reMin]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className={`h-full w-full touch-none ${draggable ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
      onPointerDown={(e) => {
        if (!draggable) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      role="img"
      aria-label={intuitiveLabels ? '极点地图（左半收敛 / 右半发散）' : 's 平面闭环极点分布'}
    >
      {/* Unstable right half plane tint */}
      <rect
        x={originX}
        y={22}
        width={W - 24 - originX}
        height={H - 48}
        fill="var(--stage-unstable-soft)"
      />

      {/* Feasible design wedge */}
      {feasiblePolygon && (
        <polygon
          points={feasiblePolygon}
          fill="var(--stage-stable-soft)"
          stroke="var(--stage-stable)"
          strokeDasharray="5 4"
          strokeWidth="1.8"
        />
      )}

      {/* Constant wn circle */}
      {wn > 0 && draggable && (
        <circle
          cx={originX}
          cy={originY}
          r={(wn / (reMax - reMin)) * (W - 48)}
          fill="none"
          stroke="var(--stage-grid-major)"
          strokeDasharray="3 3"
          strokeWidth="1.2"
        />
      )}

      {/* Real & Imaginary axes */}
      <line x1={24} y1={originY} x2={W - 20} y2={originY} stroke="var(--stage-border-strong)" strokeWidth="1.8" />
      <line x1={originX} y1={22} x2={originX} y2={H - 26} stroke="var(--stage-border-strong)" strokeWidth="1.8" />
      {!draggable &&
        [-10, -8, -6, -4, -2].map((tick) => {
          if (tick < reMin + 0.3 || tick > reMax - 0.3) return null;
          const tx = mapRe(tick);
          return (
            <g key={`re-tick-${tick}`}>
              <line x1={tx} y1={originY - 3} x2={tx} y2={originY + 3} stroke="var(--stage-ink-subtle)" strokeWidth="1.2" />
              <text x={tx} y={originY + 14} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--stage-ink-muted)">
                {tick}
              </text>
            </g>
          );
        })}
      {!draggable &&
        [-6, -4, -2, 2, 4, 6].map((tick) => {
          if (Math.abs(tick) > imMax - 0.5) return null;
          const ty = mapIm(tick);
          return (
            <g key={`im-tick-${tick}`}>
              <line x1={originX - 3} y1={ty} x2={originX + 3} y2={ty} stroke="var(--stage-ink-subtle)" strokeWidth="1.2" />
              <text x={originX + 7} y={ty + 4} fontSize="11" fontWeight="600" fill="var(--stage-ink-muted)">
                {tick > 0 ? `+j${tick}` : `-j${Math.abs(tick)}`}
              </text>
            </g>
          );
        })}
      <text x={W - 22} y={originY - 9} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-ink)">
        {intuitiveLabels ? '实部' : 'Re(s)'}
      </text>
      <text x={originX - 8} y={34} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--stage-ink)">
        {intuitiveLabels ? '虚部' : 'jω'}
      </text>

      {/* Class scatter points */}
      {scatterPoints && scatterPoints.map((pt, idx) => {
        const sigma = pt.zeta * pt.wn;
        const wd = pt.zeta < 1 ? pt.wn * Math.sqrt(Math.max(0, 1 - pt.zeta * pt.zeta)) : 0;
        return (
          <g key={`sc-${idx}`}>
            <circle
              cx={mapRe(-sigma)}
              cy={mapIm(wd)}
              r="5"
              fill={pt.satisfied ? 'var(--stage-stable)' : 'var(--stage-unstable)'}
              fillOpacity="0.85"
              stroke="var(--stage-surface)"
              strokeWidth="1.2"
            />
            {wd > 0.05 && (
              <circle
                cx={mapRe(-sigma)}
                cy={mapIm(-wd)}
                r="4"
                fill={pt.satisfied ? 'var(--stage-stable)' : 'var(--stage-unstable)'}
                fillOpacity="0.45"
              />
            )}
          </g>
        );
      })}

      {/* Root locus branches */}
      {result?.rootLocus?.branches?.map((branch, idx) => (
        <polyline
          key={`rl-${idx}`}
          fill="none"
          stroke="var(--stage-accent)"
          strokeOpacity="0.45"
          strokeWidth="2.4"
          points={branch.map((p) => `${mapRe(p.re).toFixed(1)},${mapIm(p.im).toFixed(1)}`).join(' ')}
        />
      ))}

      {/* Open-loop zeros (○) & open-loop poles (amber muted ×) */}
      {!draggable &&
        (result?.rootLocus?.openLoopPoles ?? []).map((pole, idx) => {
          const px = mapRe(pole.re);
          const py = mapIm(pole.im);
          return (
            <g key={`olp-${idx}`} opacity="0.78">
              <line x1={px - 4.5} y1={py - 4.5} x2={px + 4.5} y2={py + 4.5} stroke="var(--stage-amber, #d97706)" strokeWidth="2.2" strokeLinecap="round" />
              <line x1={px - 4.5} y1={py + 4.5} x2={px + 4.5} y2={py - 4.5} stroke="var(--stage-amber, #d97706)" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          );
        })}
      {(result?.rootLocus?.openLoopZeros ?? []).map((zero, idx) => (
        <circle
          key={`olz-${idx}`}
          cx={mapRe(zero.re)}
          cy={mapIm(zero.im)}
          r="7.5"
          fill="var(--stage-surface)"
          stroke="var(--stage-amber)"
          strokeWidth="3"
        />
      ))}

      {/* Active closed-loop poles */}
      {poles.map((pole, idx) => {
        const px = mapRe(pole.re);
        const py = mapIm(pole.im);
        const isStable = pole.re < 0;
        const color = isStable ? 'var(--stage-accent)' : 'var(--stage-unstable)';
        return (
          <g key={`pole-${idx}`}>
            {draggable && (
              <circle cx={px} cy={py} r="15" fill="var(--stage-accent-soft)" stroke={color} strokeWidth="1.5" strokeOpacity="0.7" />
            )}
            <line x1={px - 7} y1={py - 7} x2={px + 7} y2={py + 7} stroke={color} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={px - 7} y1={py + 7} x2={px + 7} y2={py - 7} stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );
      })}

      {draggable && (
        <text x={24} y={H - 6} fontSize="16" fontWeight="700" fill="var(--stage-accent)">
          拖拽 × 极点 · ζ={zeta.toFixed(2)}, ωn={wn.toFixed(2)}
        </text>
      )}
    </svg>
  );
}

export function BodeMiniSvg({
  result,
  showPhase = false,
  intuitiveLabels = false,
  hideMargins = false,
}: {
  result: ControlAnalysisResult | null;
  showPhase?: boolean;
  intuitiveLabels?: boolean;
  hideMargins?: boolean;
}) {
  const W = 360;
  const H = showPhase ? 260 : 148;
  const bode = result?.magnitude?.points ?? [];
  const phase = result?.phase?.points ?? [];
  if (bode.length < 2) {
    return (
      <div className="flex h-full items-center justify-center text-[19px] font-medium" style={{ color: 'var(--stage-ink-muted)' }}>
        {intuitiveLabels ? '正在计算回路扫频曲线…' : '正在计算频域特性…'}
      </div>
    );
  }
  const leftPad = intuitiveLabels ? 74 : 56;
  const logMin = Math.log10(Math.max(0.01, bode[0]!.x));
  const logMax = Math.log10(Math.max(0.1, bode[bode.length - 1]!.x));
  const mapX = (w: number) => leftPad + ((Math.log10(Math.max(0.01, w)) - logMin) / Math.max(0.1, logMax - logMin)) * (W - leftPad - 12);
  const magTop = 28;
  const magH = showPhase ? 96 : H - 42;
  const mapDb = (db: number) => magTop + (1 - (clamp(db, -40, 40) + 40) / 80) * magH;
  const magPath = bode.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapDb(p.y).toFixed(1)}`).join(' ');
  const zeroY = mapDb(0);

  const phTop = 148;
  const phH = 92;
  const mapDeg = (deg: number) => phTop + (1 - (clamp(deg, -270, 0) + 270) / 270) * phH;
  const phasePath = phase.length >= 2
    ? phase.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapDeg(p.y).toFixed(1)}`).join(' ')
    : '';
  const line180Y = mapDeg(-180);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-full w-full"
      role="img"
      aria-label={intuitiveLabels ? '反馈回路正弦扫频幅值与滞后角' : '频域 Bode 幅频与相频特性'}
    >
      <line x1={leftPad} y1={zeroY} x2={W - 12} y2={zeroY} stroke="var(--stage-amber)" strokeDasharray="4 4" strokeWidth="1.6" />
      <text x={leftPad - 6} y={zeroY + 5} textAnchor="end" fontSize="13.5" fontWeight="700" fill="var(--stage-amber)">
        {intuitiveLabels ? '倍数=1' : '0dB'}
      </text>
      <path data-testid="bode-mag-path" d={magPath} fill="none" stroke="var(--stage-violet)" strokeWidth="3" />
      <text x={14} y={20} fontSize="15.5" fontWeight="700" fill="var(--stage-ink)">
        {hideMargins
          ? intuitiveLabels
            ? '回路对数幅频响应'
            : '开环对数幅频 |L(jω)|'
          : intuitiveLabels
            ? `回路扫频 · 滞后安全余量 ${fmt(result?.metrics.phaseMarginDeg, 1, '°')}`
            : `L(ω) · γ=${fmt(result?.metrics.phaseMarginDeg, 1, '°')} · Kg=${fmt(result?.metrics.gainMarginDb, 2, ' dB')}`}
      </text>
      {showPhase && phasePath && (
        <g>
          <line x1={leftPad} y1={line180Y} x2={W - 12} y2={line180Y} stroke="var(--stage-unstable)" strokeDasharray="4 4" strokeWidth="1.6" />
          <text x={leftPad - 6} y={line180Y + 5} textAnchor="end" fontSize="13.5" fontWeight="700" fill="var(--stage-unstable)">
            {intuitiveLabels ? '滞后180°' : '-180°'}
          </text>
          <path data-testid="bode-phase-path" d={phasePath} fill="none" stroke="var(--stage-accent)" strokeWidth="2.8" />
          <text x={14} y={142} fontSize="15" fontWeight="700" fill="var(--stage-ink-muted)">
            {intuitiveLabels ? '回路滞后角（与输入反相红线）' : '相频 φ(ω)'}
          </text>
        </g>
      )}
    </svg>
  );
}

export function NyquistMiniSvg({
  result,
  hideMargins = false,
  asymptoteU = null,
  plantTemplate,
}: {
  result: ControlAnalysisResult | null;
  hideMargins?: boolean;
  asymptoteU?: number | null;
  plantTemplate?: ControlStageLabConfig['plantTemplate'];
}) {
  const W = 360;
  const H = 260;
  const isIntegratorView = plantTemplate === 'integrator_first_order';
  const magPts = result?.magnitude?.points ?? [];
  const phasePts = result?.phase?.points ?? [];
  const pts =
    isIntegratorView && magPts.length >= 2 && magPts.length === phasePts.length
      ? magPts.map((m, idx) => {
          const r = Math.pow(10, m.y / 20);
          const rad = (phasePts[idx]!.y * Math.PI) / 180;
          return { re: r * Math.cos(rad), im: r * Math.sin(rad) };
        })
      : (result?.nyquist?.positivePoints ?? result?.nyquist?.points ?? []);
  const cx = isIntegratorView ? W * 0.84 : W * 0.62;
  const cy = isIntegratorView ? H * 0.24 : H * 0.48;
  const scale = isIntegratorView ? 38 : 72;
  const mapRe = (re: number) =>
    cx + (isIntegratorView ? clamp(re, -7.2, 1.4) : clamp(re, -2.6, 1.8)) * scale;
  const mapIm = (im: number) =>
    cy - (isIntegratorView ? clamp(im, -5.2, 1.3) : clamp(im, -1.6, 1.6)) * scale;
  const path = pts.length >= 2
    ? pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${mapRe(p.re).toFixed(1)},${mapIm(p.im).toFixed(1)}`).join(' ')
    : '';
  const critX = mapRe(-1);
  const critY = mapIm(0);
  const asymX = asymptoteU != null && Number.isFinite(asymptoteU) ? mapRe(asymptoteU) : null;
  const placeAsymLabelRight = asymX != null && asymX < 120;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="频域 Nyquist 极坐标轨迹">
      <defs>
        <clipPath id="nyquist-mini-clip">
          <rect x="16" y="24" width={W - 32} height={H - 40} rx="4" />
        </clipPath>
      </defs>
      <line x1={18} y1={cy} x2={W - 18} y2={cy} stroke="var(--stage-border-strong)" strokeWidth="1.6" />
      <line x1={cx} y1={24} x2={cx} y2={H - 16} stroke="var(--stage-border-strong)" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={scale} fill="none" stroke="var(--stage-grid-major)" strokeDasharray="4 4" strokeWidth="1.4" />
      <g clipPath="url(#nyquist-mini-clip)">
        {asymX != null && asymptoteU != null && (
          <g>
            <line
              data-testid="nyquist-asymptote-line"
              data-asymptote-x={asymX.toFixed(1)}
              x1={asymX}
              y1={24}
              x2={asymX}
              y2={H - 16}
              stroke="var(--stage-stable)"
              strokeDasharray="5 4"
              strokeWidth="1.8"
            />
            <text
              x={placeAsymLabelRight ? asymX + 6 : asymX - 6}
              y={H - 24}
              textAnchor={placeAsymLabelRight ? 'start' : 'end'}
              fontSize="13.5"
              fontWeight="700"
              fill="var(--stage-stable)"
            >
              U = -{Math.abs(asymptoteU).toFixed(2)}
            </text>
          </g>
        )}
        {path && <path data-testid="nyquist-curve-path" d={path} fill="none" stroke="var(--stage-accent)" strokeWidth="3" />}
      </g>
      {!hideMargins && (
        <>
          <circle cx={critX} cy={critY} r="7" fill="var(--stage-unstable-soft)" stroke="var(--stage-unstable)" strokeWidth="2.5" />
          <text x={critX - 10} y={critY - 12} textAnchor="end" fontSize="15" fontWeight="800" fill="var(--stage-unstable)">(-1, j0)</text>
        </>
      )}
      <text x={14} y={20} fontSize="15.5" fontWeight="700" fill="var(--stage-ink)">
        {hideMargins
          ? 'Nyquist 极坐标轨迹 (ω > 0)'
          : `Nyquist 轨迹 · γ=${fmt(result?.metrics.phaseMarginDeg, 1, '°')} · Kg=${fmt(result?.metrics.gainMarginDb, 2, ' dB')}`}
      </text>
    </svg>
  );
}

/**
 * Commercial-grade direct-manipulation control canvas backed 100% by Rust/WASM (`useControlEngine`).
 * Implements stale-while-revalidate caching so slider drags & pole dragging update at 60fps with ZERO flicker.
 */
export function buildControlStageLabMetrics(
  result: ControlAnalysisResult,
  config: Pick<ControlStageLabConfig, 'hideMargins' | 'intuitiveLabels'>,
): ControlStageLabLiveSummary['metrics'] {
  const ann = result.teachingAnnotations;
  return {
    riseTimeSec: config.intuitiveLabels
      ? (result.metrics.riseTimeSec ?? ann?.firstCrossingRiseTimeSec ?? null)
      : (ann?.firstCrossingRiseTimeSec ?? result.metrics.riseTimeSec ?? null),
    peakTimeSec: result.metrics.peakTimeSec ?? null,
    overshootPct: result.metrics.overshootPct ?? null,
    settlingTimeSec: result.metrics.settlingTimeSec ?? null,
    phaseMarginDeg: config.hideMargins ? null : (result.metrics.phaseMarginDeg ?? null),
    gainMarginDb: config.hideMargins ? null : (result.metrics.gainMarginDb ?? null),
    asymptoticallyStable: ann?.asymptoticallyStable,
    feasibleSatisfied: ann?.feasibleRegionSatisfied,
  };
}

export function ControlStageLab({
  config,
  beatPlotState,
  role = 'student',
  canSubmit = false,
  submitted = false,
  revealReference = false,
  hotspotBuckets,
  scatterPoints,
  onSubmitPayload,
  onLiveStateChange,
}: ControlStageLabProps) {
  const initK = Number(beatPlotState?.K ?? config.initialParams?.K ?? 1.0);
  const initT = Number(beatPlotState?.T ?? config.initialParams?.T ?? 1.5);
  const initZeta = Number(beatPlotState?.zeta ?? config.initialParams?.zeta ?? 0.4);
  const initWn = Number(beatPlotState?.wn ?? config.initialParams?.wn ?? 2.2);
  const initGain = Number(beatPlotState?.gain ?? config.initialParams?.gain ?? 1.5);
  const initZeroLoc = Number(beatPlotState?.zeroLoc ?? config.initialParams?.zeroLoc ?? 3.0);
  const initParamA = Number(beatPlotState?.paramA ?? config.initialParams?.paramA ?? 2.0);
  const initKp = Number(beatPlotState?.kp ?? config.initialParams?.kp ?? 2.2);
  const initKi = Number(beatPlotState?.ki ?? config.initialParams?.ki ?? 0.2);
  const initKd = Number(beatPlotState?.kd ?? config.initialParams?.kd ?? 0.6);
  const initTau = Number(beatPlotState?.tau ?? config.initialParams?.tau ?? 0.7);
  const initAlpha = Number(beatPlotState?.alpha ?? config.initialParams?.alpha ?? 0.25);
  const initBeta = Number(beatPlotState?.beta ?? config.initialParams?.beta ?? 4.0);

  const [K, setK] = useState(initK);
  const [T, setT] = useState(initT);
  const [zeta, setZeta] = useState(initZeta);
  const [wn, setWn] = useState(initWn);
  const [gain, setGain] = useState(initGain);
  const [zeroLoc, setZeroLoc] = useState(initZeroLoc);
  const [paramA, setParamA] = useState(initParamA);
  const [kp, setKp] = useState(initKp);
  const [ki, setKi] = useState(initKi);
  const [kd, setKd] = useState(initKd);
  const [tau, setTau] = useState(initTau);
  const [alpha, setAlpha] = useState(initAlpha);
  const [beta, setBeta] = useState(initBeta);
  const [freqView, setFreqView] = useState<'bode' | 'nyquist'>(
    config.lockFreqView ?? (config.showNyquist ? 'nyquist' : 'bode'),
  );
  const activeFreqView = config.lockFreqView ?? freqView;
  const [selectedHotspot, setSelectedHotspot] = useState<{ x: number; y: number; regionId: string } | null>(null);
  const [criticalGainChoice, setCriticalGainChoice] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [shipCruiseState, setShipCruiseState] = useState<ShipCruiseControlState>(() => {
    const mode = (beatPlotState?.shipMode as StaticShipCruiseMode | undefined) ?? config.initialShipMode ?? INITIAL_SHIP_CRUISE_STATE.mode;
    const gainK = typeof beatPlotState?.K === 'number' ? beatPlotState.K : (config.initialParams?.K ?? INITIAL_SHIP_CRUISE_STATE.feedbackGainK);
    return {
      ...INITIAL_SHIP_CRUISE_STATE,
      mode,
      feedbackGainK: gainK,
      exploredModes: [mode],
      minK: gainK,
      maxK: gainK,
    };
  });

  // Sync parameters when the teacher/student advances to a new beat with explicit plotState presets
  const beatStateSignature = useMemo(() => JSON.stringify(beatPlotState ?? null), [beatPlotState]);
  const prevBeatSignatureRef = useRef<string>(beatStateSignature);
  useEffect(() => {
    if (prevBeatSignatureRef.current === beatStateSignature) return;
    prevBeatSignatureRef.current = beatStateSignature;
    if (!beatPlotState) return;
    if (typeof beatPlotState.K === 'number') {
      const kVal = beatPlotState.K;
      setK(kVal);
      setShipCruiseState((prev) => ({
        ...prev,
        feedbackGainK: kVal,
        minK: Math.min(prev.minK, kVal),
        maxK: Math.max(prev.maxK, kVal),
      }));
    }
    if (typeof beatPlotState.shipMode === 'string') {
      const nextMode = beatPlotState.shipMode as StaticShipCruiseMode;
      setShipCruiseState((prev) => ({
        ...prev,
        mode: nextMode,
        exploredModes: prev.exploredModes.includes(nextMode)
          ? prev.exploredModes
          : [...prev.exploredModes, nextMode],
      }));
    }
    if (typeof beatPlotState.T === 'number') setT(beatPlotState.T);
    if (typeof beatPlotState.zeta === 'number') setZeta(beatPlotState.zeta);
    if (typeof beatPlotState.wn === 'number') setWn(beatPlotState.wn);
    if (typeof beatPlotState.gain === 'number') setGain(beatPlotState.gain);
    if (typeof beatPlotState.zeroLoc === 'number') setZeroLoc(beatPlotState.zeroLoc);
    if (typeof beatPlotState.paramA === 'number') setParamA(beatPlotState.paramA);
    if (typeof beatPlotState.kp === 'number') setKp(beatPlotState.kp);
    if (typeof beatPlotState.ki === 'number') setKi(beatPlotState.ki);
    if (typeof beatPlotState.kd === 'number') setKd(beatPlotState.kd);
    if (typeof beatPlotState.tau === 'number') setTau(beatPlotState.tau);
    if (typeof beatPlotState.alpha === 'number') setAlpha(beatPlotState.alpha);
    if (typeof beatPlotState.beta === 'number') setBeta(beatPlotState.beta);
  }, [beatPlotState, beatStateSignature]);

  const effectiveK = typeof beatPlotState?.lockedK === 'number' ? beatPlotState.lockedK : K;
  const effectiveT = typeof beatPlotState?.lockedT === 'number' ? beatPlotState.lockedT : T;
  const effectiveZeta = typeof beatPlotState?.lockedZeta === 'number' ? beatPlotState.lockedZeta : zeta;
  const effectiveWn = typeof beatPlotState?.lockedWn === 'number' ? beatPlotState.lockedWn : wn;
  const effectiveGain = typeof beatPlotState?.lockedGain === 'number' ? beatPlotState.lockedGain : gain;
  const effectiveZeroLoc = typeof beatPlotState?.lockedZeroLoc === 'number' ? beatPlotState.lockedZeroLoc : zeroLoc;
  const effectiveParamA = typeof beatPlotState?.lockedParamA === 'number' ? beatPlotState.lockedParamA : paramA;

  const feasible = config.feasibleRegion ?? DEFAULT_FEASIBLE;
  const controllerMode = config.controllerKind ?? 'lead';
  const isValidScene = REGISTERED_SCENE_SET.has(config.scene);
  const request = useMemo(
    () =>
      buildControlStageLabRequest(
        isValidScene ? config.scene : 'second_order_spectrum',
        {
          K: effectiveK,
          T: effectiveT,
          zeta: effectiveZeta,
          wn: effectiveWn,
          gain: effectiveGain,
          zeroLoc: config.scene === 'root_locus_lab' ? config.initialParams?.zeroLoc !== undefined ? effectiveZeroLoc : undefined : effectiveZeroLoc,
          paramA: effectiveParamA,
          kp,
          ki,
          kd,
          tau,
          alpha,
          beta,
          shipCruise: shipCruiseState,
        },
        feasible,
        {
          plantNumerator: config.plantNumerator,
          plantDenominator: config.plantDenominator,
          plantTemplate: config.plantTemplate,
          controllerKind: config.controllerKind,
          gainRange: config.gainRange,
          settlingBandRatio: config.settlingBandRatio,
          timeHorizonSec: config.timeHorizonSec,
          initialShipMode: config.initialShipMode,
        },
      ),
    [
      isValidScene,
      config.scene,
      config.plantNumerator,
      config.plantDenominator,
      config.plantTemplate,
      config.controllerKind,
      config.gainRange,
      config.settlingBandRatio,
      config.timeHorizonSec,
      config.initialParams?.zeroLoc,
      config.initialShipMode,
      effectiveK,
      effectiveT,
      effectiveZeta,
      effectiveWn,
      effectiveGain,
      effectiveZeroLoc,
      effectiveParamA,
      kp,
      ki,
      kd,
      tau,
      alpha,
      beta,
      feasible,
      shipCruiseState,
    ],
  );

  const engine = useControlEngine(request, undefined, isValidScene);
  const isResultSynced = Boolean(
    engine.result && !engine.isLoading && !engine.error && engine.isAuthoritative,
  );

  // Stale-while-revalidate: retain last authoritative WASM result while next request computes so SVG NEVER flickers!
  const lastResultRef = useRef<ControlAnalysisResult | null>(null);
  const lastSceneRef = useRef<ControlStageLabScene>(config.scene);
  if (lastSceneRef.current !== config.scene) {
    lastSceneRef.current = config.scene;
    lastResultRef.current = null;
  }
  if (
    engine.result &&
    (engine.result.stepResponse?.points?.length > 1 || Boolean(engine.result.staticShipCruise))
  ) {
    lastResultRef.current = engine.result;
  }
  const result = engine.result ?? lastResultRef.current;

  const ann = result?.teachingAnnotations;
  const regime = dampingRegimeLabel(effectiveZeta);
  const stabilityStatus = classifyStabilityStatus(result);
  const bandPct = Math.round((ann?.toleranceBandRatio ?? request.settlingBandRatio ?? 0.02) * 100);
  const hasLeftVisual = config.scene !== 'first_order_anchor' && config.scene !== 'curve_hotspot_quiz';

  // Emit live telemetry summary upwards so Konling AI stays aware of current parameters & curve metrics
  const lastLiveSigRef = useRef<string>('');
  useEffect(() => {
    if (!onLiveStateChange || !result) return;
    const activeParams: Record<string, number> =
      config.scene === 'first_order_anchor'
        ? { K: effectiveK, T: effectiveT }
        : config.scene === 'three_domain_ship'
          ? { K: effectiveGain }
          : config.scene === 'root_locus_lab'
            ? config.initialParams?.zeroLoc !== undefined
              ? { K: effectiveGain, z: effectiveZeroLoc }
              : { K: effectiveGain }
          : config.scene === 'pole_zero_explorer'
            ? { z: effectiveZeroLoc, zeta: effectiveZeta }
            : config.scene === 'bode_nyquist_lab'
              ? { K: effectiveGain, T: effectiveT }
              : config.scene === 'routh_stability_lab'
                ? config.plantTemplate === 'routh_param_t_lead'
                  ? { K: effectiveGain, T: effectiveT }
                  : { K: effectiveGain, a: effectiveParamA }
                : config.scene === 'ship_cruise_static_lab'
                  ? {
                      K: shipCruiseState.feedbackGainK,
                      windDisturbanceD: shipCruiseState.windDisturbanceD,
                      coeffA: shipCruiseState.actualCoeffA,
                      noiseStepDn: shipCruiseState.noiseStepDn,
                    }
                  : config.scene === 'compensator_design_lab'
                  ? controllerMode === 'pid'
                    ? { Kp: kp, Ki: ki, Kd: kd }
                    : controllerMode === 'lag'
                      ? { K: effectiveGain, tau, beta }
                      : { K: effectiveGain, tau, alpha }
                  : { zeta: effectiveZeta, wn: effectiveWn };
    const summary: ControlStageLabLiveSummary = {
      scene: config.scene,
      params: activeParams,
      ...(config.scene === 'ship_cruise_static_lab' && result.staticShipCruise
        ? {
            staticShipCruise: {
              mode: shipCruiseState.mode,
              K: shipCruiseState.feedbackGainK,
              windDisturbanceD: shipCruiseState.windDisturbanceD,
              coeffA: shipCruiseState.actualCoeffA,
              noiseStepDn: shipCruiseState.noiseStepDn,
              actualSteadySpeed: result.staticShipCruise.actualSteadySpeed,
              windExtraDrop: result.staticShipCruise.windExtraDrop,
              noiseAbsDeltaU: result.staticShipCruise.noiseAbsDeltaU,
              windConstraintMet: result.staticShipCruise.windConstraintMet,
              noiseConstraintMet: result.staticShipCruise.noiseConstraintMet,
            },
          }
        : {}),
      metrics: buildControlStageLabMetrics(result, config),
    };
    const sig = JSON.stringify(summary);
    if (sig === lastLiveSigRef.current) return;
    lastLiveSigRef.current = sig;
    onLiveStateChange(summary);
  }, [
    ann?.asymptoticallyStable,
    ann?.feasibleRegionSatisfied,
    ann?.firstCrossingRiseTimeSec,
    alpha,
    beta,
    config,
    controllerMode,
    effectiveGain,
    effectiveK,
    effectiveParamA,
    effectiveT,
    effectiveWn,
    effectiveZeta,
    effectiveZeroLoc,
    kd,
    ki,
    kp,
    onLiveStateChange,
    result,
    shipCruiseState,
    tau,
  ]);

  const handleReset = () => {
    setK(initK);
    setT(initT);
    setZeta(initZeta);
    setWn(initWn);
    setGain(initGain);
    setZeroLoc(initZeroLoc);
    setParamA(initParamA);
    setKp(initKp);
    setKi(initKi);
    setKd(initKd);
    setTau(initTau);
    setAlpha(initAlpha);
    setBeta(initBeta);
    setSelectedHotspot(null);
  };

  const handleSubmit = async () => {
    if (!onSubmitPayload || submitting) return;
    if (config.scene !== 'curve_hotspot_quiz' && !isResultSynced) return;
    if (config.scene === 'three_domain_ship' && !criticalGainChoice) return;
    setSubmitting(true);
    try {
      if (config.scene === 'curve_hotspot_quiz' && selectedHotspot) {
        await onSubmitPayload({
          hotspot_region: selectedHotspot.regionId,
          hotspot_x: String(selectedHotspot.x),
          hotspot_y: String(selectedHotspot.y),
        });
      } else {
        await onSubmitPayload({
          zeta: effectiveZeta.toFixed(2),
          wn: effectiveWn.toFixed(2),
          K: effectiveK.toFixed(2),
          T: effectiveT.toFixed(2),
          gain: effectiveGain.toFixed(2),
          phaseMarginDeg: result?.metrics.phaseMarginDeg != null ? result.metrics.phaseMarginDeg.toFixed(1) : '',
          settlingTimeSec: stabilityStatus === 'stable' && result?.metrics.settlingTimeSec != null ? result.metrics.settlingTimeSec.toFixed(2) : '',
          feasible_satisfied: String(Boolean(ann?.feasibleRegionSatisfied)),
          ...(config.scene === 'three_domain_ship' ? { criticalGainK: criticalGainChoice } : {}),
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isValidScene) {
    return (
      <div
        data-testid="control-stage-lab-invalid-scene"
        className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border p-6 text-center"
        style={{ borderColor: 'var(--stage-unstable)', backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}
      >
        <p className="text-[20px] font-bold">当前实验面板声明了未注册的场景标识，已停止渲染。</p>
        <p className="text-[19px]">请检查课程清单中的实验场景配置，禁止隐式回退到其他系统模型。</p>
      </div>
    );
  }

  if (config.scene === 'ship_cruise_static_lab') {
    const resetMode = (beatPlotState?.shipMode as StaticShipCruiseMode | undefined) ?? config.initialShipMode ?? INITIAL_SHIP_CRUISE_STATE.mode;
    const resetK = typeof beatPlotState?.K === 'number' ? beatPlotState.K : (config.initialParams?.K ?? INITIAL_SHIP_CRUISE_STATE.feedbackGainK);
    return (
      <ShipCruiseStaticLabPanel
        title={config.title}
        state={shipCruiseState}
        result={result?.staticShipCruise}
        isLoading={engine.isLoading}
        error={engine.error}
        canSubmit={canSubmit}
        submitted={submitted}
        submitLabel={config.submitLabel}
        compactMobile={config.compactMobile}
        onChangeState={setShipCruiseState}
        onReset={() =>
          setShipCruiseState({
            ...INITIAL_SHIP_CRUISE_STATE,
            mode: resetMode,
            feedbackGainK: resetK,
            exploredModes: [resetMode],
            minK: resetK,
            maxK: resetK,
          })
        }
        onSubmitPayload={onSubmitPayload}
      />
    );
  }

  return (
    <div
      data-testid="control-stage-lab"
      data-lab-scene={config.scene}
      className="flex h-full w-full flex-col gap-2.5 p-3.5"
    >
      {/* Top telemetry readout strip (strict >= 19px stage readability floor) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {config.title && (
            <span className="text-[21px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
              {config.title}
            </span>
          )}
          {(config.scene === 'second_order_spectrum' || config.scene === 'feasible_region_challenge') && (
            <span
              className="rounded-full px-3 py-0.5 text-[19px] font-bold"
              style={{
                backgroundColor: `var(--stage-${regime.tone}-soft)`,
                color: `var(--stage-${regime.tone})`,
              }}
            >
              {regime.label}
            </span>
          )}
          {(config.scene === 'routh_stability_lab' || config.scene === 'root_locus_lab' || config.scene === 'bode_nyquist_lab' || config.scene === 'three_domain_ship') && (
            <span
              data-testid="lab-stability-badge"
              className="rounded-full px-3 py-0.5 text-[19px] font-bold"
              style={{
                backgroundColor:
                  stabilityStatus === 'stable'
                    ? 'var(--stage-stable-soft)'
                    : stabilityStatus === 'marginal'
                      ? 'var(--stage-amber-soft, rgba(217,119,6,0.14))'
                      : 'var(--stage-unstable-soft)',
                color:
                  stabilityStatus === 'stable'
                    ? 'var(--stage-stable)'
                    : stabilityStatus === 'marginal'
                      ? 'var(--stage-amber, #d97706)'
                      : 'var(--stage-unstable)',
              }}
            >
              {stabilityStatus === 'stable'
                ? '闭环稳定'
                : stabilityStatus === 'marginal'
                  ? '临界等幅振荡'
                  : '失稳越界'}
            </span>
          )}
          {config.scene === 'feasible_region_challenge' && ann?.feasibleRegionSatisfied != null && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[19px] font-bold"
              style={{
                backgroundColor: ann.feasibleRegionSatisfied
                  ? 'var(--stage-stable-soft)'
                  : 'var(--stage-unstable-soft)',
                color: ann.feasibleRegionSatisfied
                  ? 'var(--stage-stable)'
                  : 'var(--stage-unstable)',
              }}
            >
              <Sparkles className="h-4 w-4" />
              {ann.feasibleRegionSatisfied ? '已落入双指标可行域' : '未满足性能约束'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[19px] font-semibold">
          <span data-testid="lab-metric-tr" className="rounded-lg px-2.5 py-0.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
            {config.intuitiveLabels ? '上升: ' : <>t<sub>r</sub>: </>}
            <strong>
              {fmt(
                config.intuitiveLabels
                  ? (result?.metrics.riseTimeSec ?? ann?.firstCrossingRiseTimeSec)
                  : (ann?.firstCrossingRiseTimeSec ?? result?.metrics.riseTimeSec),
                2,
                's',
              )}
            </strong>
          </span>
          <span data-testid="lab-metric-mp" className="rounded-lg px-2.5 py-0.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
            {config.intuitiveLabels ? '冲过头: ' : <>M<sub>p</sub>: </>}
            <strong>{stabilityStatus === 'stable' ? fmt(result?.metrics.overshootPct, 1, '%') : '—'}</strong>
          </span>
          <span data-testid="lab-metric-ts" className="rounded-lg px-2.5 py-0.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
            {config.intuitiveLabels ? `落稳(±${bandPct}%): ` : <>t<sub>s</sub>(±{bandPct}%): </>}
            <strong>{stabilityStatus === 'stable' ? fmt(result?.metrics.settlingTimeSec, 2, 's') : '—'}</strong>
          </span>
          {!config.hideMargins && (config.scene === 'bode_nyquist_lab' || config.scene === 'compensator_design_lab' || config.scene === 'three_domain_ship' || config.scene === 'routh_stability_lab') && (
            <span data-testid="lab-metric-pm" className="rounded-lg px-2.5 py-0.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
              {config.intuitiveLabels ? '滞后余量: ' : 'γ: '}
              <strong>{fmt(result?.metrics.phaseMarginDeg, 1, '°')}</strong>
            </span>
          )}
          {!config.hideMargins && config.scene === 'bode_nyquist_lab' && (
            <span data-testid="lab-metric-gm" className="rounded-lg px-2.5 py-0.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
              K<sub>g</sub>: <strong>{typeof result?.metrics.gainMarginDb === 'number' && Number.isFinite(result.metrics.gainMarginDb) ? fmt(result.metrics.gainMarginDb, 2, ' dB') : '∞'}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[19px] font-semibold transition-colors"
            style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink-muted)' }}
          >
            <RotateCcw className="h-4 w-4" />
            重置
          </button>
        </div>
      </div>

      {/* Main visual grid */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
        {hasLeftVisual && (
          <div
            className="col-span-5 flex flex-col gap-2 rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--stage-bg)',
              borderColor: 'var(--stage-border)',
            }}
          >
            {config.scene === 'bode_nyquist_lab' ? (
              <>
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[19px] font-bold" style={{ color: 'var(--stage-accent)' }}>
                    {activeFreqView === 'nyquist' ? 'Nyquist 复平面轨迹' : 'Bode 伯德图'}
                  </span>
                  {!config.lockFreqView && (
                    <div className="flex rounded-lg border p-0.5 text-[19px]" style={{ borderColor: 'var(--stage-border)' }}>
                      <button
                        type="button"
                        onClick={() => setFreqView('bode')}
                        className="rounded-md px-2.5 py-0.5 font-bold"
                        style={{
                          backgroundColor: activeFreqView === 'bode' ? 'var(--stage-accent)' : 'transparent',
                          color: activeFreqView === 'bode' ? '#fff' : 'var(--stage-ink-muted)',
                        }}
                      >
                        Bode
                      </button>
                      <button
                        type="button"
                        onClick={() => setFreqView('nyquist')}
                        className="rounded-md px-2.5 py-0.5 font-bold"
                        style={{
                          backgroundColor: activeFreqView === 'nyquist' ? 'var(--stage-accent)' : 'transparent',
                          color: activeFreqView === 'nyquist' ? '#fff' : 'var(--stage-ink-muted)',
                        }}
                      >
                        Nyquist
                      </button>
                    </div>
                  )}
                </div>
                <div className="min-h-0 flex-1">
                  {activeFreqView === 'nyquist' ? (
                    <NyquistMiniSvg
                      result={result}
                      hideMargins={Boolean(config.hideMargins)}
                      plantTemplate={config.plantTemplate}
                      asymptoteU={config.plantTemplate === 'integrator_first_order' ? -effectiveGain * effectiveT : null}
                    />
                  ) : (
                    <BodeMiniSvg result={result} showPhase hideMargins={Boolean(config.hideMargins)} />
                  )}
                </div>
              </>
            ) : config.scene === 'compensator_design_lab' ? (
              <div className="min-h-0 flex-1">
                <BodeMiniSvg result={result} showPhase hideMargins={Boolean(config.hideMargins)} />
              </div>
            ) : (
              <>
                <div className={config.scene === 'three_domain_ship' || (config.scene === 'routh_stability_lab' && !config.hideMargins) ? 'min-h-0 flex-[1.2]' : 'min-h-0 flex-1'}>
                  <SPlaneInteractiveSvg
                    result={result}
                    zeta={effectiveZeta}
                    wn={effectiveWn}
                    draggable={config.scene === 'second_order_spectrum' || config.scene === 'feasible_region_challenge'}
                    intuitiveLabels={Boolean(config.intuitiveLabels)}
                    feasible={config.scene === 'feasible_region_challenge' ? feasible : undefined}
                    scatterPoints={config.scene === 'feasible_region_challenge' ? scatterPoints : undefined}
                    onDragPole={(nz, nw) => {
                      setZeta(nz);
                      setWn(nw);
                    }}
                  />
                </div>
                {(config.scene === 'three_domain_ship' || (config.scene === 'routh_stability_lab' && !config.hideMargins)) && (
                  <div
                    className={`${config.intuitiveLabels ? 'h-[168px]' : 'h-[144px]'} shrink-0 rounded-lg border p-1`}
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-surface)' }}
                  >
                    <BodeMiniSvg
                      result={result}
                      showPhase={Boolean(config.intuitiveLabels)}
                      intuitiveLabels={Boolean(config.intuitiveLabels)}
                      hideMargins={Boolean(config.hideMargins)}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <div
          className={`${hasLeftVisual ? 'col-span-7' : 'col-span-12'} flex flex-col rounded-xl border p-2`}
          style={{
            backgroundColor: 'var(--stage-bg)',
            borderColor: 'var(--stage-border)',
          }}
        >
          <StepResponseSvg
            result={result}
            scene={config.scene}
            K={effectiveK}
            T={effectiveT}
            selectedHotspot={selectedHotspot}
            onSelectHotspot={setSelectedHotspot}
            hotspotBuckets={hotspotBuckets}
            revealReference={revealReference || role === 'teacher'}
            targetHotspotId={config.targetHotspotId}
            outputLabel={config.outputLabel}
            settlingBandPct={bandPct}
            intuitiveLabels={Boolean(config.intuitiveLabels)}
          />
        </div>
      </div>

      {/* Bottom direct manipulation controls (strict >= 19px projection readable) */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5"
        style={{
          backgroundColor: 'var(--stage-surface-elevated)',
          borderColor: 'var(--stage-border)',
        }}
      >
        <div className="flex flex-1 flex-wrap items-center gap-5">
          {config.scene === 'first_order_anchor' && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">K = {effectiveK.toFixed(1)}</span>
                <input
                  type="range"
                  data-testid="slider-K"
                  min={0.5}
                  max={3.0}
                  step={0.1}
                  value={effectiveK}
                  onChange={(e) => setK(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              <label className="flex min-w-[230px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">T = {effectiveT.toFixed(1)}s</span>
                <input
                  type="range"
                  data-testid="slider-T"
                  min={0.3}
                  max={4.0}
                  step={0.1}
                  value={effectiveT}
                  onChange={(e) => setT(Number(e.target.value))}
                  className="flex-1 accent-amber-600"
                />
              </label>
            </>
          )}

          {(config.scene === 'second_order_spectrum' || config.scene === 'feasible_region_challenge') && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">阻尼比 ζ = {effectiveZeta.toFixed(2)}</span>
                <input
                  type="range"
                  data-testid="slider-zeta"
                  min={0}
                  max={1.6}
                  step={0.01}
                  value={effectiveZeta}
                  onChange={(e) => setZeta(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              <label className="flex min-w-[240px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">ωn = {effectiveWn.toFixed(2)} rad/s</span>
                <input
                  type="range"
                  data-testid="slider-wn"
                  min={0.8}
                  max={6.0}
                  step={0.01}
                  value={effectiveWn}
                  onChange={(e) => setWn(Number(e.target.value))}
                  className="flex-1 accent-violet-600"
                />
              </label>
            </>
          )}

          {config.scene === 'three_domain_ship' && (
            <div className="flex flex-1 flex-wrap items-center gap-4">
              <label className="flex min-w-[240px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">比例增益 K = {effectiveGain.toFixed(config.gainRange?.[2] && config.gainRange[2] >= 1 ? 0 : 2)}</span>
                <input
                  type="range"
                  data-testid="slider-gain"
                  min={config.gainRange?.[0] ?? 0.2}
                  max={config.gainRange?.[1] ?? 6.0}
                  step={config.gainRange?.[2] ?? 0.1}
                  value={effectiveGain}
                  onChange={(e) => setGain(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              {config.allowSubmit && canSubmit && (
                <label className="flex shrink-0 items-center gap-2 text-[18px] font-bold">
                  <span>临界红线 K：</span>
                  <select
                    data-testid="three-domain-critical-select"
                    value={criticalGainChoice}
                    onChange={(e) => setCriticalGainChoice(e.target.value)}
                    className="rounded-lg border px-2.5 py-1 text-[18px] font-bold"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-surface)' }}
                  >
                    <option value="">请选择临界 K…</option>
                    <option value="36">36</option>
                    <option value="42">42</option>
                    <option value="46">46</option>
                  </select>
                </label>
              )}
            </div>
          )}

          {config.scene === 'pole_zero_explorer' && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">零点位置 z = {effectiveZeroLoc.toFixed(1)}</span>
                <input
                  type="range"
                  data-testid="slider-zero"
                  min={0.6}
                  max={10.0}
                  step={0.2}
                  value={effectiveZeroLoc}
                  onChange={(e) => setZeroLoc(Number(e.target.value))}
                  className="flex-1 accent-amber-600"
                />
              </label>
              <label className="flex min-w-[210px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">阻尼比 ζ = {effectiveZeta.toFixed(2)}</span>
                <input
                  type="range"
                  data-testid="slider-zeta"
                  min={0.15}
                  max={1.4}
                  step={0.05}
                  value={effectiveZeta}
                  onChange={(e) => setZeta(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
            </>
          )}

          {config.scene === 'bode_nyquist_lab' && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">
                  开环增益 K = {effectiveGain.toFixed(config.gainRange?.[2] && config.gainRange[2] >= 1 ? 0 : 1)}
                </span>
                <input
                  type="range"
                  data-testid="slider-gain"
                  min={config.gainRange?.[0] ?? 0.3}
                  max={config.gainRange?.[1] ?? 8.0}
                  step={config.gainRange?.[2] ?? 0.1}
                  value={effectiveGain}
                  onChange={(e) => setGain(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              {!config.plantDenominator && (
                <label className="flex min-w-[210px] flex-1 items-center gap-3 text-[19px] font-bold">
                  <span className="shrink-0">惯性常数 T = {effectiveT.toFixed(1)}s</span>
                  <input
                    type="range"
                    data-testid="slider-T"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={effectiveT}
                    onChange={(e) => setT(Number(e.target.value))}
                    className="flex-1 accent-violet-600"
                  />
                </label>
              )}
            </>
          )}

          {config.scene === 'routh_stability_lab' && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">增益 K = {config.gainRange?.[2] && config.gainRange[2] >= 1 ? effectiveGain.toFixed(0) : Math.abs(effectiveGain - Number(effectiveGain.toFixed(1))) < 1e-6 ? effectiveGain.toFixed(1) : Number(effectiveGain.toFixed(6)).toString()}</span>
                <input
                  type="range"
                  data-testid="slider-gain"
                  min={config.gainRange?.[0] ?? 0.4}
                  max={config.gainRange?.[1] ?? 10.0}
                  step={config.gainRange?.[2] ?? 0.2}
                  value={effectiveGain}
                  onChange={(e) => setGain(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              {config.plantTemplate === 'routh_param_t_lead' ? (
                <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                  <span className="shrink-0">惯性常数 T = {effectiveT.toFixed(1)}</span>
                  <input
                    type="range"
                    data-testid="slider-T"
                    min={0.8}
                    max={5.0}
                    step={0.1}
                    value={effectiveT}
                    onChange={(e) => setT(Number(e.target.value))}
                    className="flex-1 accent-amber-600"
                  />
                </label>
              ) : !config.plantDenominator ? (
                <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                  <span className="shrink-0">极点参数 a = {effectiveParamA.toFixed(1)}</span>
                  <input
                    type="range"
                    data-testid="slider-paramA"
                    min={0.6}
                    max={3.5}
                    step={0.1}
                    value={effectiveParamA}
                    onChange={(e) => setParamA(Number(e.target.value))}
                    className="flex-1 accent-amber-600"
                  />
                </label>
              ) : null}
            </>
          )}

          {config.scene === 'root_locus_lab' && (
            <>
              <label className="flex min-w-[220px] flex-1 items-center gap-3 text-[19px] font-bold">
                <span className="shrink-0">根轨迹增益 K = {effectiveGain.toFixed(config.gainRange?.[2] && config.gainRange[2] >= 1 ? 0 : 1)}</span>
                <input
                  type="range"
                  data-testid="slider-gain"
                  min={config.gainRange?.[0] ?? 0.2}
                  max={config.gainRange?.[1] ?? 10.0}
                  step={config.gainRange?.[2] ?? 0.2}
                  value={effectiveGain}
                  onChange={(e) => setGain(Number(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
              </label>
              {config.initialParams?.zeroLoc !== undefined && (
                <label className="flex min-w-[210px] flex-1 items-center gap-3 text-[19px] font-bold">
                  <span className="shrink-0">开环零点 z = {effectiveZeroLoc.toFixed(1)}</span>
                  <input
                    type="range"
                    data-testid="slider-zero"
                    min={0.5}
                    max={6.0}
                    step={0.1}
                    value={effectiveZeroLoc}
                    onChange={(e) => setZeroLoc(Number(e.target.value))}
                    className="flex-1 accent-amber-600"
                  />
                </label>
              )}
            </>
          )}

          {config.scene === 'compensator_design_lab' && controllerMode === 'pid' && (
            <>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">Kp={kp.toFixed(1)}</span>
                <input type="range" data-testid="slider-kp" min={0.4} max={8.0} step={0.2} value={kp} onChange={(e) => setKp(Number(e.target.value))} className="flex-1 accent-sky-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">Ki={ki.toFixed(2)}</span>
                <input type="range" data-testid="slider-ki" min={0.0} max={2.0} step={0.05} value={ki} onChange={(e) => setKi(Number(e.target.value))} className="flex-1 accent-amber-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">Kd={kd.toFixed(2)}</span>
                <input type="range" data-testid="slider-kd" min={0.0} max={3.0} step={0.05} value={kd} onChange={(e) => setKd(Number(e.target.value))} className="flex-1 accent-violet-600" />
              </label>
            </>
          )}

          {config.scene === 'compensator_design_lab' && controllerMode === 'lead' && (
            <>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">K={effectiveGain.toFixed(1)}</span>
                <input type="range" data-testid="slider-gain" min={0.5} max={Math.min(12.0, Math.max(8.0, config.gainRange?.[1] ?? 8.0))} step={0.1} value={effectiveGain} onChange={(e) => setGain(Number(e.target.value))} className="flex-1 accent-sky-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">τ={tau.toFixed(2)}</span>
                <input type="range" data-testid="slider-tau" min={0.15} max={2.4} step={0.05} value={tau} onChange={(e) => setTau(Number(e.target.value))} className="flex-1 accent-amber-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">α={alpha.toFixed(2)}</span>
                <input type="range" data-testid="slider-alpha" min={0.1} max={0.85} step={0.05} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="flex-1 accent-violet-600" />
              </label>
            </>
          )}

          {config.scene === 'compensator_design_lab' && controllerMode === 'lag' && (
            <>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">K={effectiveGain.toFixed(1)}</span>
                <input type="range" data-testid="slider-gain" min={0.5} max={Math.min(12.0, Math.max(10.0, config.gainRange?.[1] ?? 10.0))} step={0.2} value={effectiveGain} onChange={(e) => setGain(Number(e.target.value))} className="flex-1 accent-sky-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">τ={tau.toFixed(1)}</span>
                <input type="range" data-testid="slider-tau" min={0.4} max={5.0} step={0.2} value={tau} onChange={(e) => setTau(Number(e.target.value))} className="flex-1 accent-amber-600" />
              </label>
              <label className="flex min-w-[175px] flex-1 items-center gap-2 text-[19px] font-bold">
                <span className="shrink-0">β={beta.toFixed(1)}</span>
                <input type="range" data-testid="slider-beta" min={1.5} max={8.0} step={0.5} value={beta} onChange={(e) => setBeta(Number(e.target.value))} className="flex-1 accent-violet-600" />
              </label>
            </>
          )}

          {config.scene === 'curve_hotspot_quiz' && (
            <div className="text-[19px] font-semibold" style={{ color: 'var(--stage-ink)' }}>
              {selectedHotspot
                ? `已标记曲线坐标 (t = ${selectedHotspot.x}s, c = ${selectedHotspot.y})，可重新点击调整`
                : '请直接在上方阶跃曲线上点击对应的性能指标特征位置'}
            </div>
          )}
        </div>

        {config.allowSubmit && canSubmit && onSubmitPayload && (
          <button
            type="button"
            disabled={
              submitting
              || (config.scene === 'curve_hotspot_quiz' ? !selectedHotspot : !isResultSynced)
              || (config.scene === 'three_domain_ship' && !criticalGainChoice)
            }
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[19px] font-bold text-white transition-opacity disabled:opacity-45"
            style={{ backgroundColor: submitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
          >
            {submitted ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {submitted ? '已提交（可修改重交）' : config.submitLabel ?? '提交我的方案'}
          </button>
        )}
      </div>
    </div>
  );
}
