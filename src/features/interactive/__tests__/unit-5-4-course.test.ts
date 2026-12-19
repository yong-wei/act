import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { extractLabConfig } from '@/features/interactive/classroom-runtime/stage-layouts';
import {
  hasUnrevealedFutureQuizStep,
  isQuizSpoilerProtectedStep,
  resolveRevealedCardIdsForStep,
} from '@/features/interactive/classroom-runtime/student-stage';
import type { ClassroomStageSyncPayload } from '@/features/interactive/classroom-runtime/types';
import { selectCompanionHandoutSections } from '@/features/interactive/handout-reader/classroom-handout-companion';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_5_4_COURSE_META, getUnit54StepAIContext } from '@/lib/unit-5-4-ai-contexts';
import {
  UNIT_5_4_LESSON_STEPS,
  getUNIT_5_4Step,
  isUNIT_5_4InteractivePageType,
} from '@/lib/unit-5-4-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-4/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-4/design/5-4-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-4/design/5-4-handout.md');

describe('unit 5-4 interactive course (Classroom 2.0, 2026 / quiz 7)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, verified WASM MASS curves, anti-spoiler lock, aliases, and 8-node KG', async () => {
    expect(isClassroom2MigratedRoute('unit-5-4-data-driven-mpc-transition')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-4-data-driven-mpc-transition-v1']).toBeDefined();
    expect(UNIT_5_4_LESSON_STEPS).toHaveLength(13);
    expect(getUNIT_5_4Step('step-01').id).toBe('step-01');
    expect(isUNIT_5_4InteractivePageType('parameter_slider')).toBe(true);

    // Planned v2026 aliases resolve cleanly to canonical 5-4
    expect(resolveInteractiveLessonIdentity('5-4-v2026')).toMatchObject({
      status: 'resolved',
      record: { canonicalId: '5-4' },
    });
    expect(resolveInteractiveLessonIdentity('unit-5-4-conflict-decision-quiz7-2026')).toMatchObject({
      status: 'resolved',
      record: { canonicalId: '5-4' },
    });

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const rawContractJson = JSON.parse(rawContract) as { steps: Record<string, { ai_context_spec: { page_type: string } }> };
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((a, s) => a + (s.stageDurationSec ?? 0), 0)).toBe(5400);
    expect(manifest!.steps.every((s) => s.teacherControls.openBrowse === 'teacher_toggle')).toBe(true);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      const aiCtx = getUnit54StepAIContext(step.id);
      expect(aiCtx?.pageType, step.id).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
    }

    // Approved figures
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-4-fig-01-mass-conflict-comparison.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-07')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-4-fig-02-route-tradeoff-and-safety-gate.webp');

    // Handout & banned terms
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-4', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+|rk4|Rust|WASM/i);

    // Real WASM verification & submit config extracted directly from manifest s08-lab
    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labMod = step08.modules.find((m) => m.id === 's08-lab')!;
    const labCfg = extractLabConfig(labMod);
    expect(labCfg.allowSubmit).toBe(true);
    expect(labCfg.plantTemplate).toBeUndefined();
    expect(labCfg.initialParams?.T).toBe(1.5);
    expect(step08.teacherControls.releaseActivity).toBe('teacher_toggle');
    expect(step08.interactionSpec.activityCards).toHaveLength(1);
    expect(step08.interactionSpec.activityCards?.[0]).toMatchObject({
      id: 'lab-5-4-mass-margin',
      responseKind: 'parameter.set',
    });
    const codeMod = manifest!.steps.find((s) => s.id === 'step-11')!.modules.find((m) => m.id === 's11-code')!;
    expect(codeMod.payload?.language).toBe('Octave');
    expect(String(codeMod.payload?.source).split('\n')).toHaveLength(10);

    for (const b of [
      { k: 0.5, wc: 0.2142, pm: 72.19 },
      { k: 1.0, wc: 0.3887, pm: 59.75 },
      { k: 2.0, wc: 0.6462, pm: 45.89 },
      { k: 4.0, wc: 0.9991, pm: 33.71 },
    ]) {
      const req = buildControlStageLabRequest(
        labCfg.scene,
        { K: 1, gain: b.k, T: 1.5, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
        undefined,
        {
          plantNumerator: labCfg.plantNumerator,
          plantDenominator: labCfg.plantDenominator,
          gainRange: labCfg.gainRange,
          timeHorizonSec: labCfg.timeHorizonSec,
        },
      );
      const res = await computeAnalysisServer(req);
      expect(res.result.metrics.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(res.result.metrics.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 2);
      expect(res.result.metrics.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 0);
    }

    // Anti-spoiler check across step-01..06 & step-12 real handout projection, stage meta, and modules payload
    const preRe = /17\.22|12\.96|-50\.52|\+52\.30|19\.40|统一锁定对象方程|保持相同稳定增益|固定控制器增益与结构/;
    const midRe = /表 5-4-2|连续饱和超 \$?8|连续触发降级超 \$?3|19\.40|定时看门狗|切回限幅稳态航向 PD 备用律|逐项定量驳回证据/;
    const postRe = /升至五度以上|非形式化安全认证|报警请操作员接管/;
    const runtimeHandout = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-4/interactive-handout.json'), 'utf8'));
    for (const sid of ['step-01', 'step-02', 'step-03', 'step-04', 'step-05', 'step-06', 'step-12']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const locked = isQuizSpoilerProtectedStep(st);
      expect(locked, `${sid} antiSpoiler lock`).toBe(true);
      const sections = selectCompanionHandoutSections({
        interactiveHandout: runtimeHandout,
        currentStepId: sid,
        mappedSection: null,
        followStep: false,
        isDrawer: true,
        antiSpoiler: locked,
        lockToCurrentStep: locked,
      });
      const re = sid === 'step-12' ? postRe : (sid === 'step-04' || sid === 'step-05' || sid === 'step-06') ? midRe : preRe;
      expect(JSON.stringify(sections), `${sid} handout leaks answer`).not.toMatch(re);
      expect(JSON.stringify(sections), `${sid} handout forbidden token`).not.toMatch(/KP-\d+|Rust|WASM|rk4/i);
      const stageSurface = JSON.stringify({
        title: st.title,
        subtitle: st.subtitle,
        beats: st.beats?.map((b) => ({ label: b.label, cue: b.cue })),
        handoutDrawer: st.handoutDrawer,
        ...(sid === 'step-01' || sid === 'step-02' || sid === 'step-04' || sid === 'step-05'
          ? { modules: st.modules.map((m) => m.payload) }
          : {}),
      });
      expect(stageSurface, `${sid} stage surface leaks answer`).not.toMatch(re);
    }
    expect(JSON.stringify(UNIT_5_4_COURSE_META.keyConcepts)).not.toMatch(midRe);

    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|rk4/i);

    // State-transition regression: revealing step-03 must NOT unlock step-06 / step-12 handout sections
    const preRevealSync: ClassroomStageSyncPayload = {
      activeStepId: 'step-03',
      activeBeatIndex: 0,
      activeOverlay: 'none',
      countdownEndsAt: null,
      releasedStepIds: ['step-03'],
      revealedStepIds: ['step-03'],
      releasedCardIds: ['pre-1', 'pre-2', 'pre-3'],
      revealedCardIds: ['pre-1', 'pre-2', 'pre-3'],
      stepRevealProgress: {},
      openBrowse: false,
      updatedAt: 1,
    };
    const step03 = manifest!.steps.find((s) => s.id === 'step-03')!;
    const step03Cards = step03.interactionSpec.activityCards?.map((c) => c.id) ?? [];
    expect(
      resolveRevealedCardIdsForStep({
        isDemo: false,
        demoSelfCheckedForStep: false,
        submittedCardsForStep: undefined,
        stepId: 'step-03',
        stepCardIds: step03Cards,
        teacherSync: preRevealSync,
      }),
    ).toHaveLength(3);
    const futureLockedAtStep03 = hasUnrevealedFutureQuizStep({
      steps: manifest!.steps,
      currentStepId: 'step-03',
      isDemo: false,
      demoSelfChecked: {},
      submittedCardsByStep: {},
      teacherSync: preRevealSync,
    });
    expect(futureLockedAtStep03).toBe(true);
    const step03AfterRevealSections = selectCompanionHandoutSections({
      interactiveHandout: runtimeHandout,
      currentStepId: 'step-03',
      mappedSection: null,
      followStep: false,
      isDrawer: true,
      antiSpoiler: futureLockedAtStep03,
      lockToCurrentStep: futureLockedAtStep03,
    });
    expect(step03AfterRevealSections).toHaveLength(1);
    const step03AfterRevealText = JSON.stringify(step03AfterRevealSections);
    expect(step03AfterRevealText).not.toMatch(/19\.40|表 5-4-2|保留硬件看门狗/);

    const allRevealedSync: ClassroomStageSyncPayload = {
      ...preRevealSync,
      activeStepId: 'step-12',
      releasedStepIds: ['step-03', 'step-06', 'step-12'],
      revealedStepIds: ['step-03', 'step-06', 'step-12'],
      revealedCardIds: ['pre-1', 'pre-2', 'pre-3', 'vote-5-4-ai', 'post-1', 'post-2', 'post-3'],
    };
    expect(
      hasUnrevealedFutureQuizStep({
        steps: manifest!.steps,
        currentStepId: 'step-12',
        isDemo: false,
        demoSelfChecked: {},
        submittedCardsByStep: {},
        teacherSync: allRevealedSync,
      }),
    ).toBe(false);
    expect(
      hasUnrevealedFutureQuizStep({
        steps: manifest!.steps,
        currentStepId: 'step-13',
        isDemo: false,
        demoSelfChecked: {},
        submittedCardsByStep: {},
        teacherSync: preRevealSync,
      }),
    ).toBe(false);
  }, 30000);
});
