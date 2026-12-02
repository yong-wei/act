import { ControlEngineFailure } from '@/lib/control-engine';
import type { ControlAnalysisRequest, ControlAnalysisResult } from '@/resources/control-system/analysis/types';
import type { ChallengeObject, ChallengeTask, ControllerArtifact, ControllerMethod } from '../types';
import { ANALYSIS_WHITEBOX_PROTOCOL_VERSION } from './protocol-versions';
import { buildArenaControlAnalysisRequest } from './controller-to-analysis-request';
import { extractMetricsFromAnalysisResult, type ArenaMetricSource } from './metric-extraction';

export interface ControlAnalysisService {
  compute(request: ControlAnalysisRequest): Promise<ControlAnalysisResult>;
}

const TEMPLATE_WHITEBOX_METHODS = new Set<ControllerMethod>([
  'pid',
  'serial-compensator',
  'composite-compensation',
  'optimized-pid',
  'mpc',
]);

const ANALYSIS_WHITEBOX_METHODS = new Set<ControllerMethod>([
  'pid',
  'serial-compensator',
  'composite-compensation',
  'optimized-pid',
  'mpc',
]);

export interface WhiteBoxMetricProviderContext {
  task: ChallengeTask;
  object: ChallengeObject;
  artifact: ControllerArtifact;
}

export interface WhiteBoxMetricProviderOutput {
  metrics: Record<string, number>;
  metricSources: Record<string, ArenaMetricSource>;
  analysisClosedLoopStable?: boolean;
  explanation: string[];
}

export interface SyncWhiteBoxMetricProvider {
  id: string;
  protocolVersion: string;
  evaluate: (context: WhiteBoxMetricProviderContext) => WhiteBoxMetricProviderOutput | Promise<WhiteBoxMetricProviderOutput>;
}

export function isTemplateWhiteBoxMethod(method: string): method is ControllerMethod {
  return TEMPLATE_WHITEBOX_METHODS.has(method as ControllerMethod);
}

export function isAnalysisWhiteBoxMethod(method: string): boolean {
  return ANALYSIS_WHITEBOX_METHODS.has(method as ControllerMethod);
}

export function selectWhiteBoxMetricProvider(
  method: string,
  options: { controlAnalysisService?: ControlAnalysisService } = {},
): SyncWhiteBoxMetricProvider {
  if (!isAnalysisWhiteBoxMethod(method)) {
    throw new Error(`No white-box Rust analysis provider is available for controller method ${method}.`);
  }
  return createAnalysisWhiteBoxMetricProvider(options.controlAnalysisService);
}

export function createAnalysisWhiteBoxMetricProvider(
  analysisService?: ControlAnalysisService,
): SyncWhiteBoxMetricProvider {
  return {
    id: 'control-analysis-wasm',
    protocolVersion: ANALYSIS_WHITEBOX_PROTOCOL_VERSION,
    async evaluate({ task, object, artifact }) {
      if (!analysisService) {
        throw new ControlEngineFailure({
          state: 'unavailable',
          category: 'wasm-unavailable',
          message: 'ControlAnalysisService must be explicitly provided to evaluate white-box submissions.',
          retryable: false,
        });
      }
      const request = buildArenaControlAnalysisRequest({ task, object, artifact });
      const result = await analysisService.compute(request);
      const extracted = extractMetricsFromAnalysisResult(result);

      const candidates = [
        ['overshoot', extracted.overshoot],
        ['settlingTime', extracted.settlingTime],
        ['steadyStateError', extracted.steadyStateError],
        ['itae', extracted.itae],
        ['phaseMargin', extracted.phaseMargin],
        ['gainMargin', extracted.gainMargin],
        ['bandwidth', extracted.bandwidth],
        ['controlEnergy', extracted.controlEnergy],
        ['comfortBandPeak', extracted.comfortBandPeak],
        ['hiddenScenarioWorst', extracted.hiddenScenarioWorst],
      ] as const;

      const metrics: Record<string, number> = {};
      const metricSources: Record<string, ArenaMetricSource> = {};

      for (const [key, field] of candidates) {
        metricSources[key] = field.source;
        if (field.value !== null && Number.isFinite(field.value)) {
          metrics[key] = round(field.value, key === 'steadyStateError' ? 10000 : 1000);
        }
      }

      return {
        metrics,
        metricSources,
        analysisClosedLoopStable: extracted.closedLoopStable,
        explanation: [
          `${ANALYSIS_WHITEBOX_PROTOCOL_VERSION} 由 Control Engine Rust 内核完成闭环数值求解。`,
          extracted.closedLoopStable
            ? 'Rust 控制分析引擎确认闭环极点位于左半平面。'
            : 'Rust 控制分析引擎检测到闭环不稳定或边界超限。',
        ],
      };
    },
  };
}

export function createInvalidWhiteBoxMetricOutput(errors: string[]): WhiteBoxMetricProviderOutput {
  return {
    metrics: {},
    metricSources: {
      settlingTime: 'unavailable',
      overshoot: 'unavailable',
      steadyStateError: 'unavailable',
      itae: 'unavailable',
      controlEnergy: 'unavailable',
      comfortBandPeak: 'unavailable',
      hiddenScenarioWorst: 'unavailable',
    },
    analysisClosedLoopStable: false,
    explanation: errors.length > 0 ? errors : ['控制器参数校验未通过，未执行数值评测。'],
  };
}

export function normalizeWhiteBoxMetricProviderOutput(
  output: WhiteBoxMetricProviderOutput | Record<string, number>,
): WhiteBoxMetricProviderOutput {
  if ('metrics' in output && typeof output.metrics === 'object' && output.metrics !== null) {
    return output as WhiteBoxMetricProviderOutput;
  }
  return {
    metrics: output as Record<string, number>,
    metricSources: {},
    explanation: [],
  };
}

function round(value: number, scale: number): number {
  return Number.isFinite(value) ? Math.round(value * scale) / scale : 0;
}
