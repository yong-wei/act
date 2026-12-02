import { getArenaChallengeObject, getArenaChallengeTask } from '../data/seed-challenges';
import type { ControllerMethod } from '../types';
import {
  ANALYSIS_WHITEBOX_PROTOCOL_VERSION,
  BLACKBOX_PROTOCOL_VERSION,
  BLACKBOX_OFFICIAL_PROTOCOL_VERSION,
  CODE_SANDBOX_DISABLED_PROTOCOL_VERSION,
  LEGACY_ARENA_PROTOCOL_VERSIONS,
  TEMPLATE_WHITEBOX_PROTOCOL_VERSION,
} from './protocol-versions';
import { isTemplateWhiteBoxMethod, selectWhiteBoxMetricProvider } from './whitebox-metric-provider';

export {
  ANALYSIS_WHITEBOX_PROTOCOL_VERSION,
  TEMPLATE_WHITEBOX_PROTOCOL_VERSION,
  BLACKBOX_PROTOCOL_VERSION,
  BLACKBOX_OFFICIAL_PROTOCOL_VERSION,
  CODE_SANDBOX_DISABLED_PROTOCOL_VERSION,
  LEGACY_ARENA_PROTOCOL_VERSIONS,
};

export function isLegacyArenaProtocolVersion(version: string): boolean {
  return LEGACY_ARENA_PROTOCOL_VERSIONS.has(version);
}

export function getArenaEvaluationProtocolVersion(input: {
  taskId: string;
  method?: ControllerMethod;
}): string {
  if (input.method === 'code-controller') {
    return CODE_SANDBOX_DISABLED_PROTOCOL_VERSION;
  }
  const task = getArenaChallengeTask(input.taskId);
  const object = task ? getArenaChallengeObject(task.objectId) : undefined;
  if (object?.visibility === 'black-box') {
    return BLACKBOX_OFFICIAL_PROTOCOL_VERSION;
  }
  const method = input.method ?? task?.allowedMethods.find(isTemplateWhiteBoxMethod);
  if (method && isTemplateWhiteBoxMethod(method)) {
    return selectWhiteBoxMetricProvider(method).protocolVersion;
  }
  return ANALYSIS_WHITEBOX_PROTOCOL_VERSION;
}
