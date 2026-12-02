import type { ControlAnalysisService } from './whitebox-metric-provider';
import { computeAnalysisServer, getControlEngineWasmPath } from '@/lib/control-engine/server';

export { getControlEngineWasmPath };
export type { ControlAnalysisService };

export const defaultControlAnalysisService: ControlAnalysisService = {
  async compute(request) {
    const envelope = await computeAnalysisServer(request);
    return {
      ...envelope.result,
      runtimeIdentity: envelope.runtimeIdentity,
    };
  },
};
