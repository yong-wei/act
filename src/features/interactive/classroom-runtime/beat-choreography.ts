import type {
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
  StageBeatManifest,
  StageRegionBeatOverride,
} from '@/lib/interactive-lesson-manifest';

export interface ResolvedBeatVisualState {
  beatIndex: number;
  totalBeats: number;
  beat: StageBeatManifest | null;
  visibleModuleIds: Set<string> | null;
  focusModuleIds: Set<string>;
  dimModuleIds: Set<string>;
  regionOverrides: Record<string, StageRegionBeatOverride>;
  formulaLineIds: Set<string> | null;
  formulaActiveLineId: string | null;
  codeHighlightLines: Set<number>;
  highlightGraphIds: Set<string>;
  textRevealIds: Set<string> | null;
  plotState: Record<string, unknown> | null;
}

export interface StepBeatPosition {
  stepIndex: number;
  stepId: string;
  beatIndex: number;
}

export function getStepBeats(step: InteractiveRuntimeStepManifest): StageBeatManifest[] {
  return Array.isArray(step.beats) && step.beats.length > 0 ? step.beats : [];
}

export function getStepBeatCount(step: InteractiveRuntimeStepManifest): number {
  const beats = getStepBeats(step);
  return beats.length > 0 ? beats.length : 1;
}

export function clampBeatIndex(step: InteractiveRuntimeStepManifest, beatIndex: number): number {
  const count = getStepBeatCount(step);
  if (!Number.isFinite(beatIndex) || beatIndex < 0) return 0;
  return Math.min(Math.floor(beatIndex), count - 1);
}

/**
 * Resolve module visibility, focus/dimming, Magic Move region overrides,
 * formula lines, and code highlights for a given step and beat index.
 */
export function resolveBeatVisualState(
  step: InteractiveRuntimeStepManifest,
  rawBeatIndex: number,
): ResolvedBeatVisualState {
  const beats = getStepBeats(step);
  const totalBeats = beats.length > 0 ? beats.length : 1;
  const beatIndex = clampBeatIndex(step, rawBeatIndex);
  const beat = beats[beatIndex] ?? null;

  if (!beat) {
    return {
      beatIndex: 0,
      totalBeats: 1,
      beat: null,
      visibleModuleIds: null,
      focusModuleIds: new Set(),
      dimModuleIds: new Set(),
      regionOverrides: {},
      formulaLineIds: null,
      formulaActiveLineId: null,
      codeHighlightLines: new Set(),
      highlightGraphIds: new Set(),
      textRevealIds: null,
      plotState: null,
    };
  }

  // Cumulative defaults: if a beat doesn't specify visibleModuleIds, inherit from latest prior beat that did
  let visibleList: string[] | undefined = beat.visibleModuleIds;
  let formulaLinesList: string[] | undefined = beat.formulaLineIds;
  let textRevealList: string[] | undefined = beat.textRevealIds;
  let mergedPlotState: Record<string, unknown> = {};

  for (let i = 0; i <= beatIndex; i += 1) {
    const b = beats[i]!;
    if (b.visibleModuleIds && b.visibleModuleIds.length > 0) {
      visibleList = b.visibleModuleIds;
    }
    if (b.formulaLineIds && b.formulaLineIds.length > 0) {
      formulaLinesList = b.formulaLineIds;
    }
    if (b.textRevealIds && b.textRevealIds.length > 0) {
      textRevealList = b.textRevealIds;
    }
    if (b.plotState && Object.keys(b.plotState).length > 0) {
      mergedPlotState = { ...mergedPlotState, ...b.plotState };
    }
  }

  return {
    beatIndex,
    totalBeats,
    beat,
    visibleModuleIds: visibleList ? new Set(visibleList) : null,
    focusModuleIds: new Set(beat.focusModuleIds ?? []),
    dimModuleIds: new Set(beat.dimModuleIds ?? []),
    regionOverrides: beat.regionOverrides ?? {},
    formulaLineIds: formulaLinesList ? new Set(formulaLinesList) : null,
    formulaActiveLineId: beat.formulaActiveLineId ?? null,
    codeHighlightLines: new Set(beat.codeHighlightLines ?? []),
    highlightGraphIds: new Set(beat.highlightGraphIds ?? []),
    textRevealIds: textRevealList ? new Set(textRevealList) : null,
    plotState: Object.keys(mergedPlotState).length > 0 ? mergedPlotState : null,
  };
}

/**
 * Clicker single-key advance: advances to next beat within the current step,
 * or transitions cleanly to beat 0 of the next step when on the final beat.
 */
export function advanceClickerPosition(
  manifest: InteractiveRuntimeManifest,
  currentStepIndex: number,
  currentBeatIndex: number,
): StepBeatPosition | null {
  const step = manifest.steps[currentStepIndex];
  if (!step) return null;
  const totalBeats = getStepBeatCount(step);
  if (currentBeatIndex + 1 < totalBeats) {
    return {
      stepIndex: currentStepIndex,
      stepId: step.id,
      beatIndex: currentBeatIndex + 1,
    };
  }
  const nextStep = manifest.steps[currentStepIndex + 1];
  if (!nextStep) return null;
  return {
    stepIndex: currentStepIndex + 1,
    stepId: nextStep.id,
    beatIndex: 0,
  };
}

/**
 * Clicker single-key retreat: moves to previous beat within current step,
 * or transitions to the final beat of the previous step when at beat 0.
 */
export function retreatClickerPosition(
  manifest: InteractiveRuntimeManifest,
  currentStepIndex: number,
  currentBeatIndex: number,
): StepBeatPosition | null {
  const step = manifest.steps[currentStepIndex];
  if (!step) return null;
  if (currentBeatIndex > 0) {
    return {
      stepIndex: currentStepIndex,
      stepId: step.id,
      beatIndex: currentBeatIndex - 1,
    };
  }
  const prevStep = manifest.steps[currentStepIndex - 1];
  if (!prevStep) return null;
  return {
    stepIndex: currentStepIndex - 1,
    stepId: prevStep.id,
    beatIndex: getStepBeatCount(prevStep) - 1,
  };
}

/**
 * Compute what the presenter console should show in its "Next Up" preview pane.
 */
export function resolveNextPreviewTarget(
  manifest: InteractiveRuntimeManifest,
  currentStepIndex: number,
  currentBeatIndex: number,
): {
  kind: 'next-beat' | 'next-step' | 'end';
  step?: InteractiveRuntimeStepManifest;
  stepIndex?: number;
  beatIndex?: number;
  beatLabel?: string;
  cue?: string;
} {
  const nextPos = advanceClickerPosition(manifest, currentStepIndex, currentBeatIndex);
  if (!nextPos) {
    return { kind: 'end' };
  }
  const targetStep = manifest.steps[nextPos.stepIndex]!;
  const targetBeat = getStepBeats(targetStep)[nextPos.beatIndex];
  return {
    kind: nextPos.stepIndex === currentStepIndex ? 'next-beat' : 'next-step',
    step: targetStep,
    stepIndex: nextPos.stepIndex,
    beatIndex: nextPos.beatIndex,
    beatLabel: targetBeat?.label ?? targetStep.title,
    cue: targetBeat?.cue,
  };
}

/**
 * Compute proportional uniform scale to fit a 1600x900 canvas inside any container viewport.
 */
export function computeStageScale(
  containerWidth: number,
  containerHeight: number,
  baseWidth = 1600,
  baseHeight = 900,
): { scale: number; renderedWidth: number; renderedHeight: number } {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { scale: 1, renderedWidth: baseWidth, renderedHeight: baseHeight };
  }
  const scale = Math.min(containerWidth / baseWidth, containerHeight / baseHeight);
  return {
    scale,
    renderedWidth: Math.round(baseWidth * scale * 100) / 100,
    renderedHeight: Math.round(baseHeight * scale * 100) / 100,
  };
}
