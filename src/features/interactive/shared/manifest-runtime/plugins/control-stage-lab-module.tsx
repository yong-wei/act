'use client';

import { lazy, Suspense, type ReactNode } from 'react';

import {
  REGISTERED_CONTROL_STAGE_LAB_SCENES,
  type ControlStageLabConfig,
  type ControlStageLabScene,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import type { StaticShipCruiseMode } from '@/resources/control-system/analysis/types';
import type {
  ManifestModulePlugin,
  ManifestModuleRendererInput,
  ManifestPluginSet,
} from './plugin-contract';

const ControlStageLab = lazy(async () => {
  const mod = await import('@/features/interactive/classroom-runtime/control-stage-lab');
  return { default: mod.ControlStageLab };
});

export const CONTROL_STAGE_LAB_PLUGIN_OWNER = 'manifest-runtime/control-stage-lab-module';

const VALID_SCENES = new Set<string>(REGISTERED_CONTROL_STAGE_LAB_SCENES);

function normalizeConfig(input: ManifestModuleRendererInput): ControlStageLabConfig {
  const payload = input.module.payload ?? {};
  const rawScene =
    typeof payload.scene === 'string' && payload.scene.trim().length > 0
      ? payload.scene.trim()
      : '';
  const scene = rawScene as ControlStageLabScene;
  const initialParams =
    payload.initialParams && typeof payload.initialParams === 'object'
      ? (payload.initialParams as ControlStageLabConfig['initialParams'])
      : undefined;
  const feasibleRegion =
    payload.feasibleRegion && typeof payload.feasibleRegion === 'object'
      ? (payload.feasibleRegion as ControlStageLabConfig['feasibleRegion'])
      : undefined;
  return {
    scene,
    title: typeof payload.title === 'string' ? payload.title : input.module.title,
    subtitle: typeof payload.subtitle === 'string' ? payload.subtitle : undefined,
    initialParams,
    feasibleRegion,
    targetHotspotId:
      payload.targetHotspotId === 'tr' ||
      payload.targetHotspotId === 'tp' ||
      payload.targetHotspotId === 'mp' ||
      payload.targetHotspotId === 'ts'
        ? payload.targetHotspotId
        : undefined,
    allowSubmit: Boolean(payload.allowSubmit),
    submitLabel: typeof payload.submitLabel === 'string' ? payload.submitLabel : undefined,
    showBode: Boolean(payload.showBode),
    initialShipMode:
      typeof payload.initialShipMode === 'string'
        ? (payload.initialShipMode as StaticShipCruiseMode)
        : undefined,
    compactMobile: Boolean(payload.compactMobile),
  };
}

const controlStageLabPlugin: ManifestModulePlugin<ControlStageLabConfig> = {
  key: {
    category: 'module',
    moduleKind: 'compute.panel',
    capabilityRef: 'control-stage-lab',
    contractVersion: 'control-stage-lab.v1',
  },
  owner: CONTROL_STAGE_LAB_PLUGIN_OWNER,
  schema: normalizeConfig,
  projectRole: (payload, role) =>
    role === 'student' ? { ...payload } : payload,
  render: ({ payload, role, step, onPanelSubmit }): ReactNode => (
    <Suspense fallback={<p role="status">正在加载交互实验画布…</p>}>
      <ControlStageLab
        config={payload}
        role={role}
        canSubmit={role === 'student' && Boolean(payload.allowSubmit)}
        onSubmitPayload={
          onPanelSubmit
            ? (answers) =>
                onPanelSubmit({
                  stepId: step.id,
                  submittedAt: Date.now(),
                  answers,
                })
            : undefined
        }
      />
    </Suspense>
  ),
  evidence: { classification: 'activity-response', responseKind: 'parameter.set' },
  missingRenderer: {
    requirement: 'required',
    marker: 'manifest-plugin-missing:compute.panel:control-stage-lab',
    reason: '本课的控制实验画布能力 control-stage-lab 没有已注册的渲染插件，已停止渲染该模块。',
  },
};

export const controlStageLabPluginSet: ManifestPluginSet = {
  owner: CONTROL_STAGE_LAB_PLUGIN_OWNER,
  plugins: [controlStageLabPlugin],
  declaredModuleCapabilities: [
    {
      moduleKind: 'compute.panel',
      capabilityRef: 'control-stage-lab',
      missingRenderer: controlStageLabPlugin.missingRenderer,
    },
  ],
};
